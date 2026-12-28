import { ACEITE, YERBA } from "../fixtures/catalog";
import { expect, test } from "../fixtures/test";
import { isProductsGet, openProducts, productRow, waitForProductTable } from "../helpers/ui";

test.describe("Respuestas en desorden", () => {
  test("conserva los resultados de la búsqueda más reciente", async ({ page }) => {
    await openProducts(page);
    await waitForProductTable(page);

    const yerbaStarted = page.waitForRequest(
      (request) => request.method() === "GET" && isProductsGet(request.url(), "yerba"),
    );
    await page.getByLabel("Buscar").fill("yerba");
    const firstRequest = await yerbaStarted;
    await expect(page).toHaveURL(/search=yerba/);

    const aceiteResponse = page.waitForResponse(
      (response) =>
        response.request().method() === "GET" &&
        isProductsGet(response.url(), "aceite") &&
        response.ok(),
    );
    await page.getByLabel("Buscar").fill("aceite");
    await aceiteResponse;

    await expect(page).toHaveURL(/search=aceite/);
    await expect(productRow(page, ACEITE.name)).toBeVisible();
    await expect(productRow(page, YERBA.name)).toHaveCount(0);
    await expect(page.getByText("1 producto")).toBeVisible();
    await expect(page.getByText("Mostrando 1–1 de 1 resultados")).toBeVisible();

    const firstFailure = firstRequest.failure();
    if (firstFailure) {
      expect(firstFailure.errorText.length).toBeGreaterThan(0);
    } else {
      const firstResponse = await firstRequest.response();
      if (firstResponse) {
        await expect(productRow(page, ACEITE.name)).toBeVisible();
        await expect(productRow(page, YERBA.name)).toHaveCount(0);
      }
    }

    await expect(page).toHaveURL(/search=aceite/);
    await expect(productRow(page, ACEITE.name)).toBeVisible();
    await expect(page.getByText("Mostrando 1–1 de 1 resultados")).toBeVisible();
  });
});
