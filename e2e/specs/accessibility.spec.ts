import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { ACEITE } from "../fixtures/catalog";
import { expect, test } from "../fixtures/test";
import { openCreateForm, openProducts, waitForProductTable } from "../helpers/ui";

async function expectNoSeriousViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  const serious = results.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );
  expect(serious, JSON.stringify(serious, null, 2)).toEqual([]);
}

test.describe("Accesibilidad", () => {
  test("recorre los flujos principales con el teclado", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: "Resumen" })).toBeVisible();

    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Saltar al contenido" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#contenido")).toBeFocused();

    await page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Productos", exact: true }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: "Productos", exact: true })).toBeVisible();
    await waitForProductTable(page);

    await page.getByRole("button", { name: "Nuevo producto" }).focus();
    await page.keyboard.press("Enter");
    const createDialog = page.getByRole("dialog", { name: "Nuevo producto" });
    await expect(createDialog).toBeVisible();
    await expect(createDialog.getByLabel("Nombre del producto")).toBeFocused();

    for (let index = 0; index < 12; index += 1) {
      await page.keyboard.press("Tab");
      const focusedInDialog = await createDialog.evaluate(
        (dialog) => dialog.contains(document.activeElement),
      );
      expect(focusedInDialog).toBe(true);
    }

    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Escape");
    await expect(createDialog).toBeHidden();
    await expect(page.getByRole("button", { name: "Nuevo producto" })).toBeFocused();

    await page.getByLabel("Buscar").fill(ACEITE.sku);
    await expect(page.getByRole("button", { name: `Editar ${ACEITE.name}` })).toBeVisible();
    await page.getByRole("button", { name: `Eliminar ${ACEITE.name}` }).focus();
    await page.keyboard.press("Space");
    const deleteDialog = page.getByRole("dialog", { name: "Eliminar producto" });
    await expect(deleteDialog).toBeVisible();
    await expect(deleteDialog.getByRole("button", { name: "Cancelar" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(deleteDialog).toBeHidden();
    await expect(page.getByRole("button", { name: `Eliminar ${ACEITE.name}` })).toBeFocused();

    await page.getByLabel("Buscar").fill("");
    await waitForProductTable(page);
    await page.getByRole("button", { name: "Página siguiente" }).focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/page=2/);

    const dialog = await openCreateForm(page);
    await dialog.getByRole("button", { name: "Crear producto" }).click();
    await expect(dialog.getByLabel("Nombre del producto")).toBeFocused();
    await page.keyboard.press("Escape");
  });

  test("audita las vistas principales con axe", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page.getByLabel("Indicadores principales")).toBeVisible();
    await expectNoSeriousViolations(page);

    await openProducts(page);
    await waitForProductTable(page);
    await expectNoSeriousViolations(page);

    const createDialog = await openCreateForm(page);
    await expectNoSeriousViolations(page);
    await createDialog.getByRole("button", { name: "Cancelar" }).click();

    await page.getByLabel("Buscar").fill(ACEITE.sku);
    await page.getByRole("button", { name: `Editar ${ACEITE.name}` }).click();
    await expect(page.getByRole("dialog", { name: "Editar producto" })).toBeVisible();
    await expectNoSeriousViolations(page);
    await page.getByRole("dialog", { name: "Editar producto" }).getByRole("button", { name: "Cancelar" }).click();

    await page.getByRole("button", { name: `Eliminar ${ACEITE.name}` }).click();
    await expect(page.getByRole("dialog", { name: "Eliminar producto" })).toBeVisible();
    await expectNoSeriousViolations(page);
    await page.getByRole("dialog", { name: "Eliminar producto" }).getByRole("button", { name: "Cancelar" }).click();

    await page.goto("/simulator");
    await expect(page.getByRole("heading", { name: "Simulador de inflación" })).toBeVisible();
    await expectNoSeriousViolations(page);
  });
});
