import { expect, test } from "../fixtures/test";

test.describe("Navegación", () => {
  test("redirige la raíz al resumen y muestra las vistas principales", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByRole("heading", { name: "Resumen" })).toBeVisible();
    await expect(page.getByLabel("Indicadores principales")).toBeVisible();

    await page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Productos" }).click();
    await expect(page).toHaveURL(/\/products$/);
    await expect(page.getByRole("heading", { name: "Productos", exact: true })).toBeVisible();
    await expect(page.getByRole("table", { name: "Listado de productos" })).toBeVisible();

    await page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Simulador" }).click();
    await expect(page).toHaveURL(/\/simulator$/);
    await expect(page.getByRole("heading", { name: "Simulador de inflación" })).toBeVisible();

    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: "Resumen" })).toBeVisible();
    await page.goto("/products");
    await expect(page.getByRole("heading", { name: "Productos", exact: true })).toBeVisible();
    await page.goto("/simulator");
    await expect(page.getByRole("heading", { name: "Simulador de inflación" })).toBeVisible();
  });

  test("muestra la pantalla de ruta inexistente", async ({ page }) => {
    await page.goto("/ruta-inexistente");
    await expect(page.getByRole("heading", { name: "Página no encontrada" })).toBeVisible();
    await page.getByRole("link", { name: "Ir al resumen" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
  });
});
