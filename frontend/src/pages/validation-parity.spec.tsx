import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createProductSchema } from "@marginok/shared";
import { describe, expect, it } from "vitest";
import { AppRoutes } from "../app/App";
import { CATEGORY_FIXTURES } from "../fixtures/catalog";
import { renderWithRouter } from "../test/render";

const ALMACEN = CATEGORY_FIXTURES[0];

function schemaMessages(payload: Record<string, unknown>): string[] {
  const result = createProductSchema.safeParse(payload);
  if (result.success) {
    throw new Error("Se esperaba un error de validación");
  }

  return result.error.issues.map((issue) => issue.message);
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
  return { user, dialog: await screen.findByRole("dialog", { name: "Nuevo producto" }) };
}

describe("Shared validation parity", () => {
  it("returns the same message for a negative cost in the form and the shared schema", async () => {
    const payload = {
      name: "Producto inválido",
      sku: "TEST-NEG-COST",
      category_uuid: ALMACEN.uuid,
      cost: "-10",
      sale_price: "150.00",
      target_margin: "25.00",
    };
    const { user, dialog } = await openCreateForm();
    const form = within(dialog);
    await user.type(form.getByLabelText("Nombre del producto"), payload.name);
    await user.type(form.getByLabelText("SKU"), payload.sku);
    await user.selectOptions(form.getByLabelText("Categoría"), payload.category_uuid);
    await user.type(form.getByLabelText("Costo unitario"), payload.cost);
    await user.type(form.getByLabelText("Precio de venta"), payload.sale_price);
    await user.type(form.getByLabelText("Margen deseado"), payload.target_margin);
    await user.click(form.getByRole("button", { name: "Crear producto" }));

    const formMessage = fieldErrorText(dialog, "Costo unitario");
    const sharedMessages = schemaMessages(payload);

    expect(formMessage).toBe("El valor monetario no puede ser negativo");
    expect(sharedMessages).toContain(formMessage);
  });

  it("returns the same message for an invalid desired margin in the form and the shared schema", async () => {
    const payload = {
      name: "Producto inválido",
      sku: "TEST-BAD-MARGIN",
      category_uuid: ALMACEN.uuid,
      cost: "100.00",
      sale_price: "150.00",
      target_margin: "100",
    };
    const { user, dialog } = await openCreateForm();
    const form = within(dialog);
    await user.type(form.getByLabelText("Nombre del producto"), payload.name);
    await user.type(form.getByLabelText("SKU"), payload.sku);
    await user.selectOptions(form.getByLabelText("Categoría"), payload.category_uuid);
    await user.type(form.getByLabelText("Costo unitario"), payload.cost);
    await user.type(form.getByLabelText("Precio de venta"), payload.sale_price);
    await user.type(form.getByLabelText("Margen deseado"), payload.target_margin);
    await user.click(form.getByRole("button", { name: "Crear producto" }));

    const formMessage = fieldErrorText(dialog, "Margen deseado");
    const sharedMessages = schemaMessages(payload);

    expect(formMessage).toBe(
      "El margen deseado debe ser mayor o igual a 0 y menor a 100, con hasta 2 decimales",
    );
    expect(sharedMessages).toContain(formMessage);
  });
});
