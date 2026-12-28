import { ACEITE, ALMACEN_UUID } from "../fixtures/catalog";
import { expect, test } from "../fixtures/test";
import { findProductBySku, getProduct } from "../helpers/api";
import { formatMoney, formatPercent } from "../helpers/format";
import {
  expectSuccessToast,
  fillProductForm,
  openCreateForm,
  openProducts,
  productRow,
  waitForProductTable,
} from "../helpers/ui";

const CREATED = {
  name: "Producto creado E2E",
  sku: "E2E-NEW-001",
  category: "Almacén",
  cost: "1000.00",
  salePrice: "1500.00",
  targetMargin: "30.00",
};

const EDITED = {
  cost: "2000.00",
  salePrice: "2800.00",
  targetMargin: "25.00",
};

test.describe("CRUD de productos contra la API real", () => {
  test("crea un producto, lo muestra y lo persiste", async ({ page, request }) => {
    const metrics = {
      profit: "500.00",
      current_margin: "33.33",
    };

    await openProducts(page);
    await waitForProductTable(page);
    const dialog = await openCreateForm(page);
    await fillProductForm(dialog, CREATED);
    await expect(dialog.getByText(formatMoney(metrics.profit))).toBeVisible();
    await dialog.getByRole("button", { name: "Crear producto" }).click();

    await expectSuccessToast(page, "Producto creado correctamente.");
    await page.getByLabel("Buscar").fill(CREATED.sku);
    await expect(page).toHaveURL(new RegExp(`search=${CREATED.sku}`));
    await expect(productRow(page, CREATED.name)).toBeVisible();
    await expect(productRow(page, CREATED.name)).toContainText(formatMoney(CREATED.salePrice));
    await expect(productRow(page, CREATED.name)).toContainText(formatPercent(metrics.current_margin ?? ""));

    await page.reload();
    await expect(productRow(page, CREATED.name)).toBeVisible();

    const persisted = await findProductBySku(request, CREATED.sku);
    expect(persisted.name).toBe(CREATED.name);
    expect(persisted.cost).toBe(CREATED.cost);
    expect(persisted.sale_price).toBe(CREATED.salePrice);
    expect(persisted.target_margin).toBe(CREATED.targetMargin);
    expect(persisted.profit).toBe(metrics.profit);
    expect(persisted.current_margin).toBe(metrics.current_margin);
    expect(persisted.category.uuid).toBe(ALMACEN_UUID);
  });

  test("edita costo, precio y margen, recalcula y persiste", async ({
    page,
    request,
  }) => {
    const metrics = {
      profit: "800.00",
      current_margin: "28.57",
    };

    await openProducts(page, ACEITE.sku);
    await waitForProductTable(page);
    await page.getByRole("button", { name: `Editar ${ACEITE.name}` }).click();

    const dialog = page.getByRole("dialog", { name: "Editar producto" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel("Nombre del producto")).toHaveValue(ACEITE.name);
    await expect(dialog.getByLabel("SKU")).toHaveValue(ACEITE.sku);
    await expect(dialog.getByLabel("Costo unitario")).toHaveValue(ACEITE.cost);
    await expect(dialog.getByLabel("Precio de venta")).toHaveValue(ACEITE.salePrice);
    await expect(dialog.getByLabel("Margen deseado")).toHaveValue(ACEITE.targetMargin);

    await dialog.getByLabel("Costo unitario").fill(EDITED.cost);
    await dialog.getByLabel("Precio de venta").fill(EDITED.salePrice);
    await dialog.getByLabel("Margen deseado").fill(EDITED.targetMargin);
    await dialog.getByRole("button", { name: "Guardar cambios" }).click();

    await expectSuccessToast(page, "Producto actualizado correctamente.");
    await expect(productRow(page, ACEITE.name)).toContainText(formatMoney(EDITED.salePrice));
    await expect(productRow(page, ACEITE.name)).toContainText(formatMoney(metrics.profit));
    await expect(productRow(page, ACEITE.name)).toContainText(formatPercent(metrics.current_margin ?? ""));

    await page.reload();
    await expect(productRow(page, ACEITE.name)).toContainText(formatMoney(EDITED.salePrice));

    const persisted = await getProduct(request, ACEITE.uuid);
    expect(persisted.status).toBe(200);
    expect(persisted.product?.cost).toBe(EDITED.cost);
    expect(persisted.product?.sale_price).toBe(EDITED.salePrice);
    expect(persisted.product?.target_margin).toBe(EDITED.targetMargin);
    expect(persisted.product?.profit).toBe(metrics.profit);
    expect(persisted.product?.current_margin).toBe(metrics.current_margin);
  });

  test("cancela y confirma la eliminación con persistencia real", async ({
    page,
    request,
  }) => {
    await openProducts(page, ACEITE.sku);
    await waitForProductTable(page);
    await page.getByRole("button", { name: `Eliminar ${ACEITE.name}` }).click();

    const dialog = page.getByRole("dialog", { name: "Eliminar producto" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText(ACEITE.name);
    await dialog.getByRole("button", { name: "Cancelar" }).click();
    await expect(dialog).toBeHidden();
    await expect(productRow(page, ACEITE.name)).toBeVisible();

    await page.getByRole("button", { name: `Eliminar ${ACEITE.name}` }).click();
    await page.getByRole("dialog", { name: "Eliminar producto" }).getByRole("button", { name: "Eliminar producto" }).click();
    await expectSuccessToast(page, "Producto eliminado correctamente.");
    await expect(productRow(page, ACEITE.name)).toHaveCount(0);

    await page.reload();
    await expect(page.getByText("No hay resultados para esa búsqueda")).toBeVisible();

    const deleted = await getProduct(request, ACEITE.uuid);
    expect(deleted.status).toBe(404);
    expect(deleted.message).toBe("El producto no existe");

    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: "Total de productos" })).toBeVisible();
    await expect(page.getByLabel("Indicadores principales")).toContainText("20");
  });
});
