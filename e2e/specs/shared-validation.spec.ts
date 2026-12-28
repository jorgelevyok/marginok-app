import { ALMACEN_UUID } from "../fixtures/catalog";
import { expect, test } from "../fixtures/test";
import { E2E_API_URL } from "../helpers/env";
import { listProducts, readValidationMessages } from "../helpers/api";
import {
  fieldErrorText,
  fillProductForm,
  openCreateForm,
  openProducts,
  waitForProductTable,
} from "../helpers/ui";

test.describe("Validación compartida", () => {
  test("el costo negativo muestra el mismo mensaje en el formulario y en la API", async ({
    page,
    request,
  }) => {
    const payload = {
      name: "Producto inválido E2E",
      sku: "E2E-NEG-COST",
      category_uuid: ALMACEN_UUID,
      cost: "-10",
      sale_price: "150.00",
      target_margin: "25.00",
    };
    const before = await listProducts(request, { limit: 100 });

    await openProducts(page);
    await waitForProductTable(page);
    const dialog = await openCreateForm(page);
    await fillProductForm(dialog, {
      name: payload.name,
      sku: payload.sku,
      category: "Almacén",
      cost: payload.cost,
      salePrice: payload.sale_price,
      targetMargin: payload.target_margin,
    });
    await dialog.getByRole("button", { name: "Crear producto" }).click();

    const formMessage = await fieldErrorText(dialog, "Costo unitario");
    expect(formMessage.length).toBeGreaterThan(0);

    const response = await request.post(`${E2E_API_URL}/products`, { data: payload });
    expect(response.status()).toBe(400);
    const apiMessages = readValidationMessages(await response.json());
    expect(apiMessages).toContain(formMessage);
    expect(apiMessages.find((message) => message === formMessage)).toBe(formMessage);

    const after = await listProducts(request, { limit: 100 });
    expect(after.meta.total).toBe(before.meta.total);
    expect(after.data.some((product) => product.sku === payload.sku)).toBe(false);
  });

  test("el margen deseado inválido muestra el mismo mensaje en el formulario y en la API", async ({
    page,
    request,
  }) => {
    const payload = {
      name: "Producto inválido E2E",
      sku: "E2E-BAD-MARGIN",
      category_uuid: ALMACEN_UUID,
      cost: "100.00",
      sale_price: "150.00",
      target_margin: "100",
    };
    const before = await listProducts(request, { limit: 100 });

    await openProducts(page);
    await waitForProductTable(page);
    const dialog = await openCreateForm(page);
    await fillProductForm(dialog, {
      name: payload.name,
      sku: payload.sku,
      category: "Almacén",
      cost: payload.cost,
      salePrice: payload.sale_price,
      targetMargin: payload.target_margin,
    });
    await dialog.getByRole("button", { name: "Crear producto" }).click();

    const formMessage = await fieldErrorText(dialog, "Margen deseado");
    expect(formMessage.length).toBeGreaterThan(0);

    const response = await request.post(`${E2E_API_URL}/products`, { data: payload });
    expect(response.status()).toBe(400);
    const apiMessages = readValidationMessages(await response.json());
    expect(apiMessages).toContain(formMessage);

    const after = await listProducts(request, { limit: 100 });
    expect(after.meta.total).toBe(before.meta.total);
    expect(after.data.some((product) => product.sku === payload.sku)).toBe(false);
  });
});
