import { ACEITE, LACTEOS_UUID, LOSS_PRODUCT, YERBA } from "../fixtures/catalog";
import { expect, test } from "../fixtures/test";
import { openProducts, productRow, waitForProductTable } from "../helpers/ui";

test.describe("Filtros y paginación en la URL", () => {
  test("busca por nombre y por SKU y conserva los resultados", async ({ page }) => {
    await openProducts(page);
    await waitForProductTable(page);

    await page.getByLabel("Buscar").fill("Playadito");
    await expect(page).toHaveURL(/search=Playadito/);
    await expect(productRow(page, YERBA.name)).toBeVisible();
    await expect(productRow(page, ACEITE.name)).toHaveCount(0);
    await expect(page.getByText("1 producto")).toBeVisible();

    await page.getByLabel("Buscar").fill(ACEITE.sku);
    await expect(page).toHaveURL(new RegExp(`search=${ACEITE.sku}`));
    await expect(productRow(page, ACEITE.name)).toBeVisible();
    await expect(productRow(page, YERBA.name)).toHaveCount(0);
  });

  test("filtra por categoría y estado del margen", async ({ page }) => {
    await openProducts(page);
    await waitForProductTable(page);

    await page.getByLabel("Categoría").selectOption(LACTEOS_UUID);
    await expect(page).toHaveURL(new RegExp(`category_uuid=${LACTEOS_UUID}`));
    await expect(page.getByRole("cell", { name: "Leche entera La Serenísima 1 L" })).toBeVisible();
    await expect(productRow(page, ACEITE.name)).toHaveCount(0);

    await page.getByRole("button", { name: "Limpiar filtros" }).click();
    await expect(page).not.toHaveURL(/category_uuid=/);
    await expect(productRow(page, ACEITE.name)).toBeVisible();
    await page.getByLabel("Estado del margen").selectOption("below");
    await expect(page).toHaveURL(/margin_status=below/);
    await expect(productRow(page, ACEITE.name)).toBeVisible();

    await page.getByLabel("Estado del margen").selectOption("negative");
    await expect(page).toHaveURL(/margin_status=negative/);
    await expect(productRow(page, LOSS_PRODUCT.name)).toBeVisible();
    await expect(productRow(page, ACEITE.name)).toHaveCount(0);
  });

  test("ordena, pagina y restablece la página al cambiar filtros", async ({ page }) => {
    await openProducts(page);
    await waitForProductTable(page);
    await expect(page.getByText("Mostrando 1–10 de 21 resultados")).toBeVisible();

    await page.getByRole("button", { name: "Página 2" }).click();
    await expect(page).toHaveURL(/page=2/);
    await expect(page.getByText("Mostrando 11–20 de 21 resultados")).toBeVisible();

    await page.getByLabel("Por página").selectOption("20");
    await expect(page).toHaveURL(/limit=20/);
    await expect(page).not.toHaveURL(/page=2/);
    await expect(page.getByText("Mostrando 1–20 de 21 resultados")).toBeVisible();

    await page.getByLabel("Ordenar por", { exact: true }).selectOption("cost");
    await page.getByLabel("Orden", { exact: true }).selectOption("desc");
    await expect(page).toHaveURL(/sort_by=cost/);
    await expect(page).toHaveURL(/sort_order=desc/);
    await expect(page.getByRole("row").nth(1)).toContainText("Producto simulador E2E");

    await page.getByLabel("Orden", { exact: true }).selectOption("asc");
    await expect(page).toHaveURL(/sort_by=cost/);
    await expect(page).not.toHaveURL(/sort_order=desc/);
    await expect(page.getByLabel("Orden", { exact: true })).toHaveValue("asc");
    await expect(page.getByRole("row").nth(1)).toContainText("Jabón de tocador Lux 125 g");

    await page.getByLabel("Buscar").fill("Playadito");
    await expect(page).toHaveURL(/search=Playadito/);
    await expect(page).not.toHaveURL(/page=/);
    await expect(page.getByText("1 producto")).toBeVisible();
  });

  test("restaura filtros al recargar, compartir la URL y usar atrás o adelante", async ({
    page,
    context,
  }) => {
    await page.goto(`/products?search=${ACEITE.sku}&sort_by=cost&sort_order=desc`);
    await waitForProductTable(page);
    await expect(page.getByLabel("Buscar")).toHaveValue(ACEITE.sku);
    await expect(productRow(page, ACEITE.name)).toBeVisible();

    await page.reload();
    await expect(page.getByLabel("Buscar")).toHaveValue(ACEITE.sku);
    await expect(productRow(page, ACEITE.name)).toBeVisible();

    const shared = await context.newPage();
    await shared.goto(`/products?search=Playadito`);
    await expect(shared.getByRole("table", { name: "Listado de productos" })).toBeVisible();
    await expect(productRow(shared, YERBA.name)).toBeVisible();
    await shared.close();

    await page.getByLabel("Buscar").fill("Playadito");
    await expect(page).toHaveURL(/search=Playadito/);
    await expect(productRow(page, YERBA.name)).toBeVisible();

    await page.goBack();
    await expect(page.getByLabel("Buscar")).toHaveValue(ACEITE.sku);
    await expect(productRow(page, ACEITE.name)).toBeVisible();

    await page.goForward();
    await expect(page.getByLabel("Buscar")).toHaveValue("Playadito");
    await expect(productRow(page, YERBA.name)).toBeVisible();
  });

  test("normaliza parámetros inválidos y limpia los filtros", async ({ page }) => {
    await page.goto("/products?page=0&limit=101&sort_by=stock&category_uuid=lacteos");
    await waitForProductTable(page);
    await expect(page).not.toHaveURL(/page=0/);
    await expect(page).not.toHaveURL(/limit=101/);
    await expect(page).not.toHaveURL(/sort_by=stock/);
    await expect(page).not.toHaveURL(/category_uuid=lacteos/);
    await expect(page.getByText("Mostrando 1–10 de 21 resultados")).toBeVisible();

    await page.getByLabel("Buscar").fill("Playadito");
    await expect(page).toHaveURL(/search=Playadito/);
    await page.getByRole("button", { name: "Limpiar filtros" }).click();
    await expect(page).not.toHaveURL(/search=/);
    await expect(page.getByLabel("Buscar")).toHaveValue("");
    await expect(page.getByText("21 productos")).toBeVisible();
  });
});
