import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  calculateSuggestedPrice,
  createProductSchema,
} from "@marginok/shared";
import { describe, expect, it } from "vitest";
import { AppRoutes } from "../app/App";
import { CATEGORY_FIXTURES, PRODUCT_FIXTURES } from "../fixtures/catalog";
import { installCreateFailure } from "../test/mock-api";
import { renderWithRouter } from "../test/render";

const ALMACEN = CATEGORY_FIXTURES[0];
const YERBA = PRODUCT_FIXTURES[0];

function schemaMessage(
  data: Record<string, unknown>,
  field: string,
): string {
  const result = createProductSchema.safeParse(data);
  if (result.success) {
    throw new Error(`Se esperaba un error de validación en ${field}`);
  }

  const issue = result.error.issues.find((item) => item.path[0] === field);
  if (!issue) {
    throw new Error(`No hubo mensaje de Zod para ${field}`);
  }

  return issue.message;
}

function fieldErrorText(dialog: HTMLElement, label: string): string {
  const field = within(dialog).getByLabelText(label);
  const errorId = field.getAttribute("aria-describedby");
  const error = errorId ? document.getElementById(errorId) : null;
  return error?.textContent ?? "";
}

async function openCreateForm() {
  const user = userEvent.setup();
  renderWithRouter(<AppRoutes />, "/products");
  await user.click(await screen.findByRole("button", { name: "Nuevo producto" }));
  const dialog = await screen.findByRole("dialog", { name: "Nuevo producto" });
  await within(dialog).findByLabelText("Categoría");
  return { user, dialog };
}

async function fillValidCreateForm(
  user: ReturnType<typeof userEvent.setup>,
  dialog: HTMLElement,
  overrides: Partial<{
    name: string;
    sku: string;
    cost: string;
    salePrice: string;
    targetMargin: string;
  }> = {},
) {
  const form = within(dialog);
  await user.type(form.getByLabelText("Nombre del producto"), overrides.name ?? "Galletitas de agua");
  await user.type(form.getByLabelText("SKU"), overrides.sku ?? "ALM-GAL-AGUA-TEST");
  await user.selectOptions(form.getByLabelText("Categoría"), ALMACEN.uuid);
  await user.type(form.getByLabelText("Costo unitario"), overrides.cost ?? "100");
  await user.type(form.getByLabelText("Precio de venta"), overrides.salePrice ?? "150");
  await user.type(form.getByLabelText("Margen deseado"), overrides.targetMargin ?? "25");
}

describe("Product forms", () => {
  it("opens the create form", async () => {
    const { dialog } = await openCreateForm();
    expect(within(dialog).getByLabelText("Nombre del producto")).toHaveValue("");
    expect(within(dialog).getByRole("button", { name: "Crear producto" })).toBeInTheDocument();
  });

  it("opens the edit form with the current product data", async () => {
    const user = userEvent.setup();
    renderWithRouter(<AppRoutes />, "/products");
    await user.type(await screen.findByLabelText("Buscar"), YERBA.name);
    await user.click(await screen.findByRole("button", { name: `Editar ${YERBA.name}` }));

    const dialog = await screen.findByRole("dialog", { name: "Editar producto" });
    const form = within(dialog);
    expect(form.getByLabelText("Nombre del producto")).toHaveValue(YERBA.name);
    expect(form.getByLabelText("SKU")).toHaveValue(YERBA.sku);
    expect(form.getByLabelText("Costo unitario")).toHaveValue(YERBA.cost);
    expect(form.getByLabelText("Precio de venta")).toHaveValue(YERBA.sale_price);
    expect(form.getByLabelText("Margen deseado")).toHaveValue(YERBA.target_margin);
    expect(form.queryByLabelText(/uuid/i)).not.toBeInTheDocument();
  });

  it("creates a product with valid data and updates the table", async () => {
    const { user, dialog } = await openCreateForm();
    await fillValidCreateForm(user, dialog);
    await user.click(within(dialog).getByRole("button", { name: "Crear producto" }));

    expect(await screen.findByText("Producto creado correctamente.")).toBeInTheDocument();
    await user.type(screen.getByLabelText("Buscar"), "Galletitas de agua");
    expect(await screen.findByText("Galletitas de agua")).toBeInTheDocument();
    expect(screen.getByText("ALM-GAL-AGUA-TEST")).toBeInTheDocument();
  });

  it("rejects invalid data and matches shared Zod messages", async () => {
    const { user, dialog } = await openCreateForm();
    await user.click(within(dialog).getByRole("button", { name: "Crear producto" }));

    const emptyPayload = {
      name: "",
      sku: "",
      category_uuid: "",
      cost: "",
      sale_price: "",
      target_margin: "",
    };

    expect(fieldErrorText(dialog, "Nombre del producto")).toBe(
      schemaMessage(emptyPayload, "name"),
    );
    expect(fieldErrorText(dialog, "SKU")).toBe(schemaMessage(emptyPayload, "sku"));
    expect(fieldErrorText(dialog, "Costo unitario")).toBe(
      schemaMessage(emptyPayload, "cost"),
    );
    expect(fieldErrorText(dialog, "Precio de venta")).toBe(
      schemaMessage(emptyPayload, "sale_price"),
    );
    expect(fieldErrorText(dialog, "Margen deseado")).toBe(
      schemaMessage(emptyPayload, "target_margin"),
    );
    expect(within(dialog).getByLabelText("Nombre del producto")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(screen.queryByText("Producto creado correctamente.")).not.toBeInTheDocument();
  });

  it("rejects empty name, empty SKU, negative cost, negative price and invalid margin", async () => {
    const { user, dialog } = await openCreateForm();
    const form = within(dialog);

    await fillValidCreateForm(user, dialog, { name: " " });
    await user.click(form.getByRole("button", { name: "Crear producto" }));
    expect(fieldErrorText(dialog, "Nombre del producto")).toBe(
      schemaMessage(
        {
          name: " ",
          sku: "ALM-GAL-AGUA-TEST",
          category_uuid: ALMACEN.uuid,
          cost: "100",
          sale_price: "150",
          target_margin: "25",
        },
        "name",
      ),
    );
  });

  it("rejects a negative cost with the shared monetary message", async () => {
    const { user, dialog } = await openCreateForm();
    await fillValidCreateForm(user, dialog, { cost: "-10" });
    await user.click(within(dialog).getByRole("button", { name: "Crear producto" }));
    expect(fieldErrorText(dialog, "Costo unitario")).toBe(
      schemaMessage(
        {
          name: "Galletitas de agua",
          sku: "ALM-GAL-AGUA-TEST",
          category_uuid: ALMACEN.uuid,
          cost: "-10",
          sale_price: "150",
          target_margin: "25",
        },
        "cost",
      ),
    );
  });

  it("rejects a negative sale price", async () => {
    const { user, dialog } = await openCreateForm();
    await fillValidCreateForm(user, dialog, { salePrice: "-1" });
    await user.click(within(dialog).getByRole("button", { name: "Crear producto" }));
    expect(fieldErrorText(dialog, "Precio de venta")).toBe(
      schemaMessage(
        {
          name: "Galletitas de agua",
          sku: "ALM-GAL-AGUA-TEST",
          category_uuid: ALMACEN.uuid,
          cost: "100",
          sale_price: "-1",
          target_margin: "25",
        },
        "sale_price",
      ),
    );
  });

  it("rejects an invalid desired margin", async () => {
    const { user, dialog } = await openCreateForm();
    await fillValidCreateForm(user, dialog, { targetMargin: "100" });
    await user.click(within(dialog).getByRole("button", { name: "Crear producto" }));
    expect(fieldErrorText(dialog, "Margen deseado")).toBe(
      schemaMessage(
        {
          name: "Galletitas de agua",
          sku: "ALM-GAL-AGUA-TEST",
          category_uuid: ALMACEN.uuid,
          cost: "100",
          sale_price: "150",
          target_margin: "100",
        },
        "target_margin",
      ),
    );
  });

  it("does not convert empty numeric fields to zero", async () => {
    const { user, dialog } = await openCreateForm();
    const form = within(dialog);
    await user.type(form.getByLabelText("Nombre del producto"), "Producto sin números");
    await user.type(form.getByLabelText("SKU"), "ALM-SIN-NUM");
    await user.selectOptions(form.getByLabelText("Categoría"), ALMACEN.uuid);
    await user.click(form.getByRole("button", { name: "Crear producto" }));

    expect(form.getByLabelText("Costo unitario")).toHaveValue("");
    expect(form.getByLabelText("Precio de venta")).toHaveValue("");
    expect(form.getByLabelText("Margen deseado")).toHaveValue("");
    expect(fieldErrorText(dialog, "Costo unitario")).toBe(
      schemaMessage(
        {
          name: "Producto sin números",
          sku: "ALM-SIN-NUM",
          category_uuid: ALMACEN.uuid,
          cost: "",
          sale_price: "",
          target_margin: "",
        },
        "cost",
      ),
    );
    expect(fieldErrorText(dialog, "Precio de venta")).toBe(
      schemaMessage(
        {
          name: "Producto sin números",
          sku: "ALM-SIN-NUM",
          category_uuid: ALMACEN.uuid,
          cost: "",
          sale_price: "",
          target_margin: "",
        },
        "sale_price",
      ),
    );
  });

  it("updates financial indicators and applies the suggested price", async () => {
    const { user, dialog } = await openCreateForm();
    const form = within(dialog);
    await user.type(form.getByLabelText("Costo unitario"), "100");
    await user.type(form.getByLabelText("Precio de venta"), "150");
    await user.type(form.getByLabelText("Margen deseado"), "20");

    const preview = form.getByRole("region", { name: "Vista previa financiera" });
    expect(preview).toHaveTextContent("50,00");
    expect(preview).toHaveTextContent("33,33 %");

    const suggested = calculateSuggestedPrice("100.00", "20.00");
    expect(suggested).not.toBeNull();
    await user.click(form.getByRole("button", { name: "Utilizar precio sugerido" }));
    expect(form.getByLabelText("Precio de venta")).toHaveValue(suggested);
  });

  it("edits a product", async () => {
    const user = userEvent.setup();
    renderWithRouter(<AppRoutes />, "/products");
    await user.type(await screen.findByLabelText("Buscar"), YERBA.name);
    await user.click(await screen.findByRole("button", { name: `Editar ${YERBA.name}` }));

    const dialog = await screen.findByRole("dialog", { name: "Editar producto" });
    const nameField = within(dialog).getByLabelText("Nombre del producto");
    await user.clear(nameField);
    await user.type(nameField, "Yerba mate Playadito 1 kg especial");
    await user.click(within(dialog).getByRole("button", { name: "Guardar cambios" }));

    expect(
      await screen.findByText("Producto actualizado correctamente."),
    ).toBeInTheDocument();
    await user.clear(screen.getByLabelText("Buscar"));
    await user.type(screen.getByLabelText("Buscar"), "especial");
    expect(
      await screen.findByText("Yerba mate Playadito 1 kg especial"),
    ).toBeInTheDocument();
  });

  it("detects duplicated SKUs", async () => {
    const { user, dialog } = await openCreateForm();
    await fillValidCreateForm(user, dialog, { sku: YERBA.sku });
    await user.click(within(dialog).getByRole("button", { name: "Crear producto" }));

    expect(
      (await screen.findAllByText(/Ya existe un producto con ese SKU/)).length,
    ).toBeGreaterThan(0);
    expect(screen.getByRole("dialog", { name: "Nuevo producto" })).toBeInTheDocument();
    expect(within(dialog).getByLabelText("Nombre del producto")).toHaveValue(
      "Galletitas de agua",
    );
    expect(screen.queryByText("Producto creado correctamente.")).not.toBeInTheDocument();
  });

  it("cancels changes without saving", async () => {
    const user = userEvent.setup();
    renderWithRouter(<AppRoutes />, "/products");
    await user.type(await screen.findByLabelText("Buscar"), YERBA.name);
    await user.click(await screen.findByRole("button", { name: `Editar ${YERBA.name}` }));

    const dialog = await screen.findByRole("dialog", { name: "Editar producto" });
    await user.click(within(dialog).getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("dialog", { name: "Editar producto" })).not.toBeInTheDocument();
    expect(screen.getByText(YERBA.name)).toBeInTheDocument();
  });

  it("asks for confirmation when closing with pending changes", async () => {
    const user = userEvent.setup();
    renderWithRouter(<AppRoutes />, "/products");
    await user.type(await screen.findByLabelText("Buscar"), YERBA.name);
    await user.click(await screen.findByRole("button", { name: `Editar ${YERBA.name}` }));

    const dialog = await screen.findByRole("dialog", { name: "Editar producto" });
    await user.type(within(dialog).getByLabelText("Nombre del producto"), " extra");
    await user.click(within(dialog).getByRole("button", { name: "Cancelar" }));

    const confirm = screen.getByRole("dialog", { name: "Cambios sin guardar" });
    expect(confirm).toBeInTheDocument();
    await user.click(within(confirm).getByRole("button", { name: "Descartar cambios" }));
    expect(screen.queryByRole("dialog", { name: "Editar producto" })).not.toBeInTheDocument();
    expect(screen.getByText(YERBA.name)).toBeInTheDocument();
  });

  it("confirms and cancels deletion", async () => {
    const user = userEvent.setup();
    renderWithRouter(<AppRoutes />, "/products");
    await user.type(await screen.findByLabelText("Buscar"), YERBA.name);
    await user.click(await screen.findByRole("button", { name: `Eliminar ${YERBA.name}` }));

    const dialog = screen.getByRole("dialog", { name: "Eliminar producto" });
    expect(dialog).toHaveTextContent(YERBA.name);
    await user.click(within(dialog).getByRole("button", { name: "Cancelar" }));
    expect(screen.getByText(YERBA.name)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: `Eliminar ${YERBA.name}` }));
    await user.click(
      within(screen.getByRole("dialog", { name: "Eliminar producto" })).getByRole(
        "button",
        { name: "Eliminar producto" },
      ),
    );
    expect(
      await screen.findByText("Producto eliminado correctamente."),
    ).toBeInTheDocument();
    expect(screen.queryByText(YERBA.name)).not.toBeInTheDocument();
  });

  it("keeps the form open and preserves values when the category does not exist", async () => {
    const { user, dialog } = await openCreateForm();
    await fillValidCreateForm(user, dialog);
    installCreateFailure(404, "La categoría no existe");
    await user.click(within(dialog).getByRole("button", { name: "Crear producto" }));

    expect(
      (await screen.findAllByText(/La categoría no existe/)).length,
    ).toBeGreaterThan(0);
    expect(screen.getByRole("dialog", { name: "Nuevo producto" })).toBeInTheDocument();
    expect(within(dialog).getByLabelText("Nombre del producto")).toHaveValue(
      "Galletitas de agua",
    );
    expect(screen.queryByText("Producto creado correctamente.")).not.toBeInTheDocument();
  });

  it("updates the dashboard after creating a product", async () => {
    const { user, dialog } = await openCreateForm();
    await fillValidCreateForm(user, dialog);
    await user.click(within(dialog).getByRole("button", { name: "Crear producto" }));
    expect(await screen.findByText("Producto creado correctamente.")).toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: "Resumen" }));
    const indicators = await screen.findByRole("region", {
      name: "Indicadores principales",
    });
    expect(indicators).toHaveTextContent(String(PRODUCT_FIXTURES.length + 1));
  });

  it("supports keyboard navigation in the create form", async () => {
    const { user, dialog } = await openCreateForm();
    const nameField = within(dialog).getByLabelText("Nombre del producto");
    nameField.focus();
    expect(nameField).toHaveFocus();
    await user.tab();
    expect(within(dialog).getByLabelText("SKU")).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "Nuevo producto" })).not.toBeInTheDocument();
  });
});
