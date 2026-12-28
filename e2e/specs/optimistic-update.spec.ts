import { ACEITE } from "../fixtures/catalog";
import { expect, test } from "../fixtures/test";
import { getProduct } from "../helpers/api";
import { formatMoney } from "../helpers/format";
import {
  expectErrorToast,
  expectSuccessToast,
  openProducts,
  productRow,
  enableDemoUpdateFailure,
  waitForProductTable,
} from "../helpers/ui";

const NEXT_PRICE = "2499.00";

test.describe("Actualización optimista", () => {
  test("muestra el nuevo precio antes de que el servidor confirme", async ({
    page,
    request,
  }) => {
    let releasePatch: (() => void) | undefined;
    const patchHeld = new Promise<void>((resolve) => {
      releasePatch = resolve;
    });
    let patchReleased = false;

    await page.route(`**/products/${ACEITE.uuid}`, async (route) => {
      if (route.request().method() !== "PATCH") {
        await route.continue();
        return;
      }

      await patchHeld;
      patchReleased = true;
      await route.continue();
    });

    await openProducts(page, ACEITE.sku);
    await waitForProductTable(page);
    await expect(productRow(page, ACEITE.name)).toContainText(formatMoney(ACEITE.salePrice));

    await page.getByRole("button", { name: `Editar ${ACEITE.name}` }).click();
    const dialog = page.getByRole("dialog", { name: "Editar producto" });
    await dialog.getByLabel("Precio de venta").fill(NEXT_PRICE);
    await dialog.getByRole("button", { name: "Guardar cambios" }).click();

    await expect(productRow(page, ACEITE.name)).toContainText(formatMoney(NEXT_PRICE));
    await expect(page.getByText("Guardado pendiente", { exact: true })).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: "Producto actualizado correctamente." })).toHaveCount(0);
    expect(patchReleased).toBe(false);

    const patchResponse = page.waitForResponse(
      (response) =>
        response.request().method() === "PATCH" &&
        response.url().includes(`/products/${ACEITE.uuid}`),
    );
    releasePatch?.();
    const response = await patchResponse;
    expect(response.ok()).toBe(true);
    expect(patchReleased).toBe(true);

    await expectSuccessToast(page, "Producto actualizado correctamente.");
    await page.reload();
    await expect(productRow(page, ACEITE.name)).toContainText(formatMoney(NEXT_PRICE));

    const persisted = await getProduct(request, ACEITE.uuid);
    expect(persisted.product?.sale_price).toBe(NEXT_PRICE);
  });

  test("restaura los valores si el backend de demostración responde 500", async ({
    page,
    request,
  }) => {
    await openProducts(page, ACEITE.sku);
    await waitForProductTable(page);
    await enableDemoUpdateFailure(page);

    await page.getByRole("button", { name: `Editar ${ACEITE.name}` }).click();
    const dialog = page.getByRole("dialog", { name: "Editar producto" });
    await dialog.getByLabel("Precio de venta").fill(NEXT_PRICE);
    await dialog.getByRole("button", { name: "Guardar cambios" }).click();

    await expect(productRow(page, ACEITE.name)).toContainText(formatMoney(NEXT_PRICE));
    await expect(page.getByText("Guardado pendiente", { exact: true })).toBeVisible();

    const failure = await page.waitForResponse(
      (response) =>
        response.request().method() === "PATCH" &&
        response.url().includes(`/products/${ACEITE.uuid}`),
    );
    expect(failure.status()).toBe(500);

    await expect(productRow(page, ACEITE.name)).toContainText(formatMoney(ACEITE.salePrice));
    await expect(productRow(page, ACEITE.name)).toContainText(formatMoney(ACEITE.profit));
    await expect(page.getByText("Valores restaurados", { exact: true })).toBeVisible();
    await expectErrorToast(page, "No se pudo actualizar el producto. Se restauraron los valores anteriores.");
    await expect(page.getByRole("status").filter({ hasText: "Producto actualizado correctamente." })).toHaveCount(0);

    const persistedAfterFailure = await getProduct(request, ACEITE.uuid);
    expect(persistedAfterFailure.product?.sale_price).toBe(ACEITE.salePrice);
    expect(persistedAfterFailure.product?.cost).toBe(ACEITE.cost);
    expect(persistedAfterFailure.product?.profit).toBe(ACEITE.profit);

    const retryDialog = page.getByRole("dialog", { name: "Editar producto" });
    await expect(retryDialog).toBeVisible();
    await expect(retryDialog.getByLabel("Precio de venta")).toHaveValue(NEXT_PRICE);
    await expect(retryDialog.getByText("Fallo de demostración controlado. El producto no fue modificado.")).toBeVisible();

    await retryDialog.getByRole("button", { name: "Guardar cambios" }).click();
    await expectSuccessToast(page, "Producto actualizado correctamente.");
    await expect(productRow(page, ACEITE.name)).toContainText(formatMoney(NEXT_PRICE));

    const persistedAfterRetry = await getProduct(request, ACEITE.uuid);
    expect(persistedAfterRetry.product?.sale_price).toBe(NEXT_PRICE);
  });
});
