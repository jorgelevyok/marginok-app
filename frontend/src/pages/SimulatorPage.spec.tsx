import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  calculateCostSimulation,
  calculateProductMetrics,
  simulateProductSchema,
} from "@marginok/shared";
import { describe, expect, it } from "vitest";
import { AppRoutes } from "../app/App";
import { buildDashboardMetrics } from "../features/dashboard/dashboard-metrics";
import { SimulatorView } from "../features/simulator/SimulatorView";
import { CATEGORY_FIXTURES, PRODUCT_FIXTURES } from "../fixtures/catalog";
import { formatMoney, formatPercent } from "../lib/format";
import { renderWithRouter } from "../test/render";

const PLAYADITO = PRODUCT_FIXTURES[0];

function normalizeText(value: string): string {
  return value.replace(/\u00a0/g, " ");
}

function expectMoney(element: HTMLElement | null, value: string) {
  expect(normalizeText(element?.textContent ?? "")).toContain(
    normalizeText(formatMoney(value)),
  );
}

function schemaMessage(
  data: Record<string, unknown>,
  field: string,
): string {
  const result = simulateProductSchema.safeParse(data);
  if (result.success) {
    throw new Error(`Se esperaba un error de validación en ${field}`);
  }

  const issue = result.error.issues.find((item) => item.path[0] === field);
  if (!issue) {
    throw new Error(`No hubo mensaje de Zod para ${field}`);
  }

  return issue.message;
}

async function openSimulator(productName = PLAYADITO.name) {
  const user = userEvent.setup();
  renderWithRouter(<AppRoutes />, "/simulator");
  await user.selectOptions(
    screen.getByLabelText("Producto"),
    screen.getByRole("option", { name: new RegExp(productName) }),
  );
  return user;
}

describe("Simulator", () => {
  it("selects a product and loads its original values", async () => {
    await openSimulator();

    expect(screen.getByText(PLAYADITO.sku)).toBeInTheDocument();
    expect(screen.getByLabelText("Margen de ganancia deseado")).toHaveValue(
      PLAYADITO.target_margin,
    );
    expect(screen.getByText("Situación actual")).toBeInTheDocument();
  });

  it("searches products by name and SKU", async () => {
    const user = userEvent.setup();
    renderWithRouter(<AppRoutes />, "/simulator");

    await user.type(screen.getByLabelText("Buscar producto"), "Playadito");
    expect(
      screen.getByRole("option", { name: /Yerba mate Playadito 1 kg/ }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("option", { name: /Aceite de girasol/ }),
    ).not.toBeInTheDocument();

    await user.clear(screen.getByLabelText("Buscar producto"));
    await user.type(screen.getByLabelText("Buscar producto"), "FIA-CAR-PIC-KG");
    expect(
      screen.getByRole("option", { name: /Carne picada común por kg/ }),
    ).toBeInTheDocument();
  });

  it("selects the product from the products table", async () => {
    const user = userEvent.setup();
    renderWithRouter(<AppRoutes />, "/products");
    await user.type(screen.getByLabelText("Buscar"), PLAYADITO.name);
    await user.click(
      screen.getByRole("button", { name: `Simular aumento de ${PLAYADITO.name}` }),
    );

    expect(
      await screen.findByRole("heading", { name: "Simulador de inflación" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Producto")).toHaveValue(PLAYADITO.uuid);
    expect(screen.getByText(PLAYADITO.sku)).toBeInTheDocument();
  });

  it("simulates a 0% increase without changing the cost", async () => {
    const user = await openSimulator();
    await user.type(
      screen.getByLabelText("Porcentaje estimado de aumento del costo"),
      "0",
    );

    expectMoney(screen.getByText("Costo actualizado").parentElement, PLAYADITO.cost);
  });

  it("simulates a 10% increase and updates results automatically", async () => {
    const user = await openSimulator();
    await user.click(screen.getByRole("button", { name: "10%" }));

    const expected = calculateCostSimulation({
      cost: PLAYADITO.cost,
      salePrice: PLAYADITO.sale_price,
      targetMargin: PLAYADITO.target_margin,
      inflationPercentage: "10.00",
    });

    expectMoney(
      screen.getByText("Costo actualizado").parentElement,
      expected.adjusted_cost,
    );
    expect(
      screen.getByRole("heading", { name: "Comparación financiera" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 3, name: "Situación actual" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Aumento sin cambiar el precio" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Aumento con precio sugerido" }),
    ).toBeInTheDocument();
  });

  it("accepts decimal percentages and a different target margin", async () => {
    const user = await openSimulator();
    await user.type(
      screen.getByLabelText("Porcentaje estimado de aumento del costo"),
      "10.5",
    );
    const margin = screen.getByLabelText("Margen de ganancia deseado");
    await user.clear(margin);
    await user.type(margin, "30");

    const expected = calculateCostSimulation({
      cost: PLAYADITO.cost,
      salePrice: PLAYADITO.sale_price,
      targetMargin: "30.00",
      inflationPercentage: "10.50",
    });

    expectMoney(
      screen.getByText("Costo actualizado").parentElement,
      expected.adjusted_cost,
    );
    const results = screen
      .getByRole("heading", { name: "Resultados" })
      .closest("section");
    expect(results).toHaveTextContent("30,00 %");
  });

  it("rejects invalid percentages and margins with shared messages", async () => {
    const user = await openSimulator();
    const inflation = screen.getByLabelText(
      "Porcentaje estimado de aumento del costo",
    );
    await user.type(inflation, "-5");
    expect(
      await screen.findByText(
        schemaMessage(
          { inflation_percentage: "-5", target_margin: PLAYADITO.target_margin },
          "inflation_percentage",
        ),
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText("Costo actualizado")).not.toBeInTheDocument();

    await user.clear(inflation);
    await user.type(inflation, "10");
    const margin = screen.getByLabelText("Margen de ganancia deseado");
    await user.clear(margin);
    await user.type(margin, "100");
    expect(
      await screen.findByText(
        schemaMessage(
          { inflation_percentage: "10", target_margin: "100" },
          "target_margin",
        ),
      ),
    ).toBeInTheDocument();
  });

  it("shows negative and undefined metrics", async () => {
    const user = await openSimulator("Carne picada común por kg");
    await user.click(screen.getByRole("button", { name: "10%" }));
    expect(
      screen.getByText(/el producto genera pérdidas/),
    ).toBeInTheDocument();

    await user.selectOptions(
      screen.getByLabelText("Producto"),
      screen.getByRole("option", { name: /Harina 000 Cañuelas 1 kg/ }),
    );
    await user.click(screen.getByRole("button", { name: "10%" }));
    expect(screen.getByText(/margen resultante es indefinido/)).toBeInTheDocument();
  });

  it("resets simulation parameters", async () => {
    const user = await openSimulator();
    await user.click(screen.getByRole("button", { name: "15%" }));
    await user.click(screen.getByRole("button", { name: "Restablecer parámetros" }));

    expect(
      screen.getByLabelText("Porcentaje estimado de aumento del costo"),
    ).toHaveValue("");
    expect(screen.getByLabelText("Margen de ganancia deseado")).toHaveValue(
      PLAYADITO.target_margin,
    );
  });

  it("does not change products until the user confirms", async () => {
    const user = await openSimulator();
    await user.click(screen.getByRole("button", { name: "10%" }));
    expectMoney(screen.getByText("Costo unitario").parentElement, PLAYADITO.cost);

    await user.click(screen.getByRole("button", { name: "Aplicar nuevos valores" }));
    const dialog = screen.getByRole("dialog", { name: "Aplicar nuevos valores" });
    await user.click(within(dialog).getByRole("button", { name: "Cancelar" }));
    expectMoney(screen.getByText("Costo unitario").parentElement, PLAYADITO.cost);
  });

  it("updates only the cost after confirmation", async () => {
    const user = await openSimulator();
    await user.click(screen.getByRole("button", { name: "10%" }));
    await user.click(screen.getByRole("button", { name: "Aplicar nuevos valores" }));
    await user.click(
      within(screen.getByRole("dialog", { name: "Aplicar nuevos valores" })).getByRole(
        "button",
        { name: "Aplicar nuevos valores" },
      ),
    );

    expect(
      await screen.findByText("Valores simulados aplicados en esta sesión."),
    ).toBeInTheDocument();

    const expected = calculateCostSimulation({
      cost: PLAYADITO.cost,
      salePrice: PLAYADITO.sale_price,
      targetMargin: PLAYADITO.target_margin,
      inflationPercentage: "10.00",
    });
    expectMoney(
      screen.getByText("Costo unitario").parentElement,
      expected.adjusted_cost,
    );
    expectMoney(
      screen.getByText("Precio de venta").parentElement,
      PLAYADITO.sale_price,
    );
  });

  it("updates cost, suggested price and desired margin when requested", async () => {
    const user = await openSimulator();
    await user.click(screen.getByRole("button", { name: "10%" }));
    const margin = screen.getByLabelText("Margen de ganancia deseado");
    await user.clear(margin);
    await user.type(margin, "30");
    await user.click(screen.getByRole("button", { name: "Aplicar nuevos valores" }));

    const dialog = screen.getByRole("dialog", { name: "Aplicar nuevos valores" });
    await user.click(
      within(dialog).getByLabelText("Actualizar el costo y el precio sugerido"),
    );
    await user.click(within(dialog).getByLabelText(/Guardar también el margen deseado/));
    await user.click(
      within(dialog).getByRole("button", { name: "Aplicar nuevos valores" }),
    );

    const expected = calculateCostSimulation({
      cost: PLAYADITO.cost,
      salePrice: PLAYADITO.sale_price,
      targetMargin: "30.00",
      inflationPercentage: "10.00",
    });

    expect(
      await screen.findByText("Valores simulados aplicados en esta sesión."),
    ).toBeInTheDocument();
    expectMoney(
      screen.getByText("Costo unitario").parentElement,
      expected.adjusted_cost,
    );
    expectMoney(
      screen.getByText("Precio de venta").parentElement,
      expected.suggested_price ?? "",
    );
    const current = screen
      .getByRole("heading", { level: 2, name: "Situación actual" })
      .closest("section");
    expect(current).toHaveTextContent("30,00 %");
  });

  it("updates the products table and dashboard after applying changes", async () => {
    const user = await openSimulator();
    await user.click(screen.getByRole("button", { name: "10%" }));
    await user.click(screen.getByRole("button", { name: "Aplicar nuevos valores" }));
    await user.click(
      within(screen.getByRole("dialog", { name: "Aplicar nuevos valores" })).getByRole(
        "button",
        { name: "Aplicar nuevos valores" },
      ),
    );
    expect(
      await screen.findByText("Valores simulados aplicados en esta sesión."),
    ).toBeInTheDocument();

    const expected = calculateCostSimulation({
      cost: PLAYADITO.cost,
      salePrice: PLAYADITO.sale_price,
      targetMargin: PLAYADITO.target_margin,
      inflationPercentage: "10.00",
    });

    await user.click(screen.getByRole("link", { name: "Productos" }));
    await user.type(screen.getByLabelText("Buscar"), PLAYADITO.name);
    expectMoney(screen.getByRole("table"), expected.adjusted_cost);

    await user.click(screen.getByRole("link", { name: "Resumen" }));
    const updatedMetrics = calculateProductMetrics({
      cost: expected.adjusted_cost,
      salePrice: PLAYADITO.sale_price,
      targetMargin: PLAYADITO.target_margin,
    });
    const dashboard = buildDashboardMetrics(
      PRODUCT_FIXTURES.map((product) =>
        product.uuid === PLAYADITO.uuid
          ? {
              ...product,
              cost: expected.adjusted_cost,
              ...updatedMetrics,
            }
          : product,
      ),
    );
    const indicators = screen.getByRole("region", {
      name: "Indicadores principales",
    });
    expect(indicators).toHaveTextContent(formatPercent(dashboard.averageMargin));
    expect(indicators).toHaveTextContent(String(dashboard.belowTargetCount));
  });

  it("supports keyboard navigation", async () => {
    const user = userEvent.setup();
    renderWithRouter(<AppRoutes />, "/simulator");
    const search = screen.getByLabelText("Buscar producto");
    search.focus();
    expect(search).toHaveFocus();
    await user.tab();
    expect(screen.getByLabelText("Producto")).toHaveFocus();
  });

  it("shows the loading state", () => {
    renderWithRouter(
      <SimulatorView
        catalog={{ status: "loading" }}
        onRetry={() => undefined}
        onApply={async () => PLAYADITO}
      />,
    );
    expect(screen.getByLabelText("Cargando simulador")).toBeInTheDocument();
  });

  it("shows the error state", () => {
    renderWithRouter(
      <SimulatorView
        catalog={{ status: "error", message: "No se pudo leer el catálogo" }}
        onRetry={() => undefined}
        onApply={async () => PLAYADITO}
      />,
    );
    expect(screen.getByText("No se pudo cargar el simulador")).toBeInTheDocument();
  });

  it("shows the empty catalog state", () => {
    renderWithRouter(
      <SimulatorView
        catalog={{
          status: "success",
          products: [],
          categories: CATEGORY_FIXTURES,
        }}
        onRetry={() => undefined}
        onApply={async () => PLAYADITO}
      />,
    );
    expect(screen.getByText("No hay productos para simular")).toBeInTheDocument();
  });
});
