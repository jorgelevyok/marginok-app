import { ACEITE } from "../fixtures/catalog";
import { resetE2eDatabase } from "../helpers/database";
import { expect, test } from "../fixtures/test";
import { E2E_API_URL } from "../helpers/env";
import {
  expectErrorToast,
  expectSuccessToast,
  openCreateForm,
  openProducts,
  waitForProductTable,
} from "../helpers/ui";

test.describe("Estados de interfaz", () => {
  test("muestra la carga inicial y la actualización de resultados", async ({ page }) => {
    let releaseList: (() => void) | undefined;
    const listHeld = new Promise<void>((resolve) => {
      releaseList = resolve;
    });

    await page.route(`${E2E_API_URL}/products?*`, async (route) => {
      await listHeld;
      await route.continue();
    });
    await page.route(`${E2E_API_URL}/products`, async (route) => {
      if (route.request().method() === "GET") {
        await listHeld;
      }
      await route.continue();
    });

    const navigation = page.goto("/products");
    await expect(page.getByRole("status", { name: "Cargando productos" })).toBeVisible();
    releaseList?.();
    await navigation;
    await waitForProductTable(page);

    await page.getByLabel("Buscar").fill("Playadito");
    await expect(page.getByText("1 producto")).toBeVisible();
  });

  test("muestra un error de conexión y permite reintentar", async ({ page }) => {
    let failNext = true;
    await page.route(`${E2E_API_URL}/products**`, async (route) => {
      if (failNext && route.request().method() === "GET") {
        await route.abort("failed");
        return;
      }

      await route.continue();
    });

    await page.goto("/products");
    await expect(page.getByRole("heading", { name: "No se pudieron cargar los productos" })).toBeVisible();
    failNext = false;
    await page.getByRole("button", { name: "Reintentar" }).click();
    await waitForProductTable(page);
  });

  test("muestra un error HTTP 500 y permite reintentar", async ({ page }) => {
    let failNext = true;
    await page.route(`${E2E_API_URL}/products**`, async (route) => {
      if (failNext && route.request().method() === "GET") {
        await route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({
            statusCode: 500,
            message: "Error interno",
            error: "Internal Server Error",
          }),
        });
        return;
      }

      await route.continue();
    });

    await page.goto("/products");
    await expect(page.getByRole("heading", { name: "No se pudieron cargar los productos" })).toBeVisible();
    failNext = false;
    await page.getByRole("button", { name: "Reintentar" }).click();
    await waitForProductTable(page);
  });

  test("muestra listado vacío, búsqueda sin resultados y vistas sin productos", async ({
    page,
  }) => {
    resetE2eDatabase({ emptyProducts: true });

    await page.goto("/products");
    await expect(page.getByRole("heading", { name: "Todavía no hay productos" })).toBeVisible();

    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: "Todavía no hay productos para resumir" })).toBeVisible();

    await page.goto("/simulator");
    await expect(page.getByRole("heading", { name: "No hay productos para simular" })).toBeVisible();

    resetE2eDatabase();
    await openProducts(page);
    await waitForProductTable(page);
    await page.getByLabel("Buscar").fill("sku-inexistente-e2e");
    await expect(page.getByRole("heading", { name: "No hay resultados para esa búsqueda" })).toBeVisible();
  });

  test("muestra validaciones, operaciones pendientes y notificaciones", async ({
    page,
  }) => {
    await openProducts(page, ACEITE.sku);
    await waitForProductTable(page);

    const dialog = await openCreateForm(page);
    await dialog.getByRole("button", { name: "Crear producto" }).click();
    await expect(dialog.getByLabel("Nombre del producto")).toHaveAttribute("aria-invalid", "true");
    await dialog.getByRole("button", { name: "Cancelar" }).click();

    let releasePatch: (() => void) | undefined;
    const patchHeld = new Promise<void>((resolve) => {
      releasePatch = resolve;
    });
    await page.route(`**/products/${ACEITE.uuid}`, async (route) => {
      if (route.request().method() === "PATCH") {
        await patchHeld;
      }
      await route.continue();
    });

    await page.getByRole("button", { name: `Editar ${ACEITE.name}` }).click();
    const editDialog = page.getByRole("dialog", { name: "Editar producto" });
    await editDialog.getByLabel("Precio de venta").fill("2399.00");
    await editDialog.getByRole("button", { name: "Guardar cambios" }).click();
    await expect(page.getByText("Guardado pendiente", { exact: true })).toBeVisible();
    releasePatch?.();
    await expectSuccessToast(page, "Producto actualizado correctamente.");

    await page.getByLabel("Herramienta de demostración: Simular error en la próxima actualización").check();
    await page.getByRole("button", { name: `Editar ${ACEITE.name}` }).click();
    const retryDialog = page.getByRole("dialog", { name: "Editar producto" });
    await retryDialog.getByLabel("Precio de venta").fill("2599.00");
    await retryDialog.getByRole("button", { name: "Guardar cambios" }).click();
    await expectErrorToast(page, "No se pudo actualizar el producto. Se restauraron los valores anteriores.");
  });
});
