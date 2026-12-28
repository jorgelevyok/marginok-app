import { expect, test } from "../fixtures/test";
import { openCreateForm, openProducts, waitForProductTable } from "../helpers/ui";

const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "mobile", width: 390, height: 844 },
] as const;

async function expectNoGlobalOverflow(page: import("@playwright/test").Page): Promise<void> {
  const overflow = await page.evaluate(() => {
    const root = document.documentElement;
    return root.scrollWidth - root.clientWidth;
  });
  expect(overflow).toBeLessThanOrEqual(1);
}

test.describe("Diseño responsive", () => {
  for (const viewport of VIEWPORTS) {
    test(`mantiene navegación, formularios y tabla en ${viewport.name}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto("/dashboard");
      await expect(page.getByRole("heading", { name: "Resumen" })).toBeVisible();
      await expectNoGlobalOverflow(page);

      if (viewport.width < 1024) {
        await page.getByRole("button", { name: "Abrir menú" }).click();
      }

      await page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Productos" }).click();
      await waitForProductTable(page);
      await expect(page.getByRole("region", { name: "Tabla de productos, desplazamiento horizontal" })).toBeVisible();
      await expectNoGlobalOverflow(page);

      const dialog = await openCreateForm(page);
      await expect(dialog.getByLabel("Nombre del producto")).toBeVisible();
      await expect(dialog.getByRole("button", { name: "Crear producto" })).toBeVisible();
      await dialog.getByRole("button", { name: "Cancelar" }).click();

      if (viewport.width < 1024) {
        await page.getByRole("button", { name: "Abrir menú" }).click();
      }

      await page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Simulador" }).click();
      await expect(page.getByRole("heading", { name: "Simulador de inflación" })).toBeVisible();
      await expectNoGlobalOverflow(page);
    });
  }
});
