import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { AppRoutes } from "../../app/App";
import { queryKeys } from "../../app/query-client";
import { CATEGORY_FIXTURES } from "../../fixtures/catalog";
import { renderWithRouter } from "../../test/render";

describe("query invalidation", () => {
  it("refreshes the product list after a successful create", async () => {
    const user = userEvent.setup();
    const { queryClient } = renderWithRouter(<AppRoutes />, "/products");
    await user.click(await screen.findByRole("button", { name: "Nuevo producto" }));

    const dialog = await screen.findByRole("dialog", { name: "Nuevo producto" });
    const form = within(dialog);
    await user.type(form.getByLabelText("Nombre del producto"), "Producto invalidado");
    await user.type(form.getByLabelText("SKU"), "ALM-INV-001");
    await user.selectOptions(form.getByLabelText("Categoría"), CATEGORY_FIXTURES[0].uuid);
    await user.type(form.getByLabelText("Costo unitario"), "100");
    await user.type(form.getByLabelText("Precio de venta"), "150");
    await user.type(form.getByLabelText("Margen deseado"), "25");
    await user.click(form.getByRole("button", { name: "Crear producto" }));

    expect(await screen.findByText("Producto creado correctamente.")).toBeInTheDocument();
    expect(
      queryClient.getQueryCache().findAll({ queryKey: queryKeys.products }).length,
    ).toBeGreaterThan(0);

    await user.type(screen.getByLabelText("Buscar"), "Producto invalidado");
    expect(await screen.findByText("ALM-INV-001")).toBeInTheDocument();
  });
});
