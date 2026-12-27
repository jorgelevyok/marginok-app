import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { AppRoutes } from "../app/App";
import { PRODUCT_FIXTURES } from "../fixtures/catalog";
import { expectNoAxeViolations } from "../test/axe";
import { installMockApi, installNetworkFailure } from "../test/mock-api";
import { renderWithRouter } from "../test/render";

const YERBA = PRODUCT_FIXTURES[0];
const ACEITE = PRODUCT_FIXTURES[1];

describe("accessibility", () => {
  it("has no axe violations on the dashboard", async () => {
    renderWithRouter(<AppRoutes />, "/dashboard");
    await screen.findByRole("heading", { name: "Resumen" });
    await screen.findByRole("region", { name: "Indicadores principales" });
    await expectNoAxeViolations();
  });

  it("has no axe violations on the product table", async () => {
    renderWithRouter(<AppRoutes />, "/products");
    await screen.findByRole("table", { name: "Listado de productos" });
    await expectNoAxeViolations();
  });

  it("has no axe violations on the create form", async () => {
    const user = userEvent.setup();
    renderWithRouter(<AppRoutes />, "/products");
    await user.click(await screen.findByRole("button", { name: "Nuevo producto" }));
    await screen.findByRole("dialog", { name: "Nuevo producto" });
    await expectNoAxeViolations();
  });

  it("has no axe violations on the edit form", async () => {
    const user = userEvent.setup();
    renderWithRouter(<AppRoutes />, "/products");
    await user.type(await screen.findByLabelText("Buscar"), YERBA.name);
    await user.click(
      await screen.findByRole("button", { name: `Editar ${YERBA.name}` }),
    );
    await screen.findByRole("dialog", { name: "Editar producto" });
    await screen.findByLabelText("Nombre del producto");
    await expectNoAxeViolations();
  });

  it("has no axe violations on the delete dialog", async () => {
    const user = userEvent.setup();
    renderWithRouter(<AppRoutes />, "/products");
    await user.type(await screen.findByLabelText("Buscar"), YERBA.name);
    await user.click(
      await screen.findByRole("button", { name: `Eliminar ${YERBA.name}` }),
    );
    await screen.findByRole("dialog", { name: "Eliminar producto" });
    await expectNoAxeViolations();
  });

  it("has no axe violations on the simulator", async () => {
    const user = userEvent.setup();
    renderWithRouter(<AppRoutes />, "/simulator");
    await user.selectOptions(
      await screen.findByLabelText("Producto"),
      await screen.findByRole("option", { name: new RegExp(YERBA.name) }),
    );
    await expectNoAxeViolations();
  });

  it("has no axe violations on error, empty and loading states", async () => {
    installNetworkFailure();
    const { unmount } = renderWithRouter(<AppRoutes />, "/products");
    await screen.findByText("No se pudieron cargar los productos");
    await expectNoAxeViolations();
    unmount();

    installMockApi({ products: [] });
    const empty = renderWithRouter(<AppRoutes />, "/products");
    await screen.findByText("Todavía no hay productos");
    await expectNoAxeViolations();
    empty.unmount();

    installMockApi();
    renderWithRouter(<AppRoutes />, "/dashboard");
    expect(screen.getByLabelText("Cargando resumen")).toBeInTheDocument();
    await expectNoAxeViolations();
  });

  it("exposes a skip link and a logical first tab stop", async () => {
    const user = userEvent.setup();
    renderWithRouter(<AppRoutes />, "/dashboard");
    await screen.findByRole("heading", { name: "Resumen" });

    await user.tab();
    expect(screen.getByRole("link", { name: "Saltar al contenido" })).toHaveFocus();
  });

  it("keeps focus inside the delete dialog, starts on cancel and restores focus", async () => {
    const user = userEvent.setup();
    renderWithRouter(<AppRoutes />, "/products");
    await user.type(await screen.findByLabelText("Buscar"), YERBA.name);
    const deleteButton = await screen.findByRole("button", {
      name: `Eliminar ${YERBA.name}`,
    });
    await user.click(deleteButton);

    const dialog = await screen.findByRole("dialog", { name: "Eliminar producto" });
    expect(within(dialog).getByRole("button", { name: "Cancelar" })).toHaveFocus();

    await user.tab();
    expect(dialog.contains(document.activeElement)).toBe(true);
    await user.tab();
    expect(dialog.contains(document.activeElement)).toBe(true);
    await user.tab();
    expect(dialog.contains(document.activeElement)).toBe(true);

    await user.keyboard("{Escape}");
    expect(
      screen.queryByRole("dialog", { name: "Eliminar producto" }),
    ).not.toBeInTheDocument();
    await waitFor(() => {
      expect(deleteButton).toHaveFocus();
    });
  });

  it("associates labels, required fields and validation messages", async () => {
    const user = userEvent.setup();
    renderWithRouter(<AppRoutes />, "/products");
    await user.click(await screen.findByRole("button", { name: "Nuevo producto" }));
    const dialog = await screen.findByRole("dialog", { name: "Nuevo producto" });
    const name = within(dialog).getByLabelText("Nombre del producto");

    expect(name).toBeRequired();
    await user.click(within(dialog).getByRole("button", { name: "Crear producto" }));
    expect(name).toHaveAttribute("aria-invalid", "true");
    expect(name.getAttribute("aria-describedby")).toBeTruthy();
    expect(name).toHaveFocus();
  });

  it("announces success notifications and allows closing them", async () => {
    const user = userEvent.setup();
    renderWithRouter(<AppRoutes />, "/products");
    await user.click(await screen.findByRole("button", { name: "Nuevo producto" }));
    const dialog = await screen.findByRole("dialog", { name: "Nuevo producto" });
    const form = within(dialog);

    await user.type(form.getByLabelText("Nombre del producto"), "Galletitas de agua");
    await user.type(form.getByLabelText("SKU"), "ALM-GAL-A11Y");
    await user.selectOptions(
      form.getByLabelText("Categoría"),
      form.getByRole("option", { name: "Almacén" }),
    );
    await user.type(form.getByLabelText("Costo unitario"), "100");
    await user.type(form.getByLabelText("Precio de venta"), "150");
    await user.type(form.getByLabelText("Margen deseado"), "25");
    await user.click(form.getByRole("button", { name: "Crear producto" }));

    const toast = await screen.findByRole("status");
    expect(toast).toHaveTextContent("Producto creado correctamente.");
    await user.click(screen.getByRole("button", { name: "Cerrar notificación" }));
    expect(screen.queryByText("Producto creado correctamente.")).not.toBeInTheDocument();
  });

  it("exposes sortable headers and the current page", async () => {
    const user = userEvent.setup();
    renderWithRouter(<AppRoutes />, "/products");
    const table = await screen.findByRole("table", { name: "Listado de productos" });

    expect(
      within(table).getByRole("columnheader", { name: /Producto/ }),
    ).toHaveAttribute("aria-sort", "ascending");
    expect(
      screen.getByRole("region", {
        name: "Tabla de productos, desplazamiento horizontal",
      }),
    ).toHaveAttribute("tabindex", "0");

    await user.click(screen.getByRole("button", { name: "Ordenar por Costo" }));
    expect(
      within(table).getByRole("columnheader", { name: /Costo/ }),
    ).toHaveAttribute("aria-sort", "ascending");

    expect(screen.getByRole("button", { name: "Página 1" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("button", { name: "Página anterior" })).toBeDisabled();
    expect(
      screen.getByRole("button", { name: `Editar ${ACEITE.name}` }),
    ).toBeInTheDocument();
  });

  it("focuses the first invalid simulation field", async () => {
    const user = userEvent.setup();
    renderWithRouter(<AppRoutes />, "/simulator");
    await user.selectOptions(
      await screen.findByLabelText("Producto"),
      await screen.findByRole("option", { name: new RegExp(YERBA.name) }),
    );
    await user.click(screen.getByRole("button", { name: "Confirmar simulación" }));
    expect(
      screen.getByLabelText("Porcentaje estimado de aumento del costo"),
    ).toHaveFocus();
  });
});
