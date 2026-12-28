import { expect, type Locator, type Page } from "@playwright/test";

export async function openProducts(page: Page, search = ""): Promise<void> {
  const path = search.length > 0 ? `/products?search=${encodeURIComponent(search)}` : "/products";
  await page.goto(path);
  await expect(page.getByRole("heading", { name: "Productos", exact: true })).toBeVisible();
}

export async function waitForProductTable(page: Page): Promise<Locator> {
  const table = page.getByRole("table", { name: "Listado de productos" });
  await expect(table).toBeVisible();
  return table;
}

export function productRow(page: Page, name: string): Locator {
  return page.getByRole("row").filter({ hasText: name });
}

export async function enableDemoUpdateFailure(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Modo demo" }).click();
  await page
    .getByLabel("Herramienta de demostración: Simular error en la próxima actualización")
    .check();
  await page.keyboard.press("Escape");
}

export async function openCreateForm(page: Page): Promise<Locator> {
  await page.getByRole("button", { name: "Nuevo producto" }).click();
  const dialog = page.getByRole("dialog", { name: "Nuevo producto" });
  await expect(dialog).toBeVisible();
  return dialog;
}

export async function fillProductForm(
  dialog: Locator,
  values: {
    name: string;
    sku: string;
    category: string;
    cost: string;
    salePrice: string;
    targetMargin: string;
  },
): Promise<void> {
  await dialog.getByLabel("Nombre del producto").fill(values.name);
  await dialog.getByLabel("SKU").fill(values.sku);
  await dialog.getByLabel("Categoría").selectOption({ label: values.category });
  await dialog.getByLabel("Costo unitario").fill(values.cost);
  await dialog.getByLabel("Precio de venta").fill(values.salePrice);
  await dialog.getByLabel("Margen deseado").fill(values.targetMargin);
}

export async function fieldErrorText(dialog: Locator, label: string): Promise<string> {
  const field = dialog.getByLabel(label);
  const describedBy = await field.getAttribute("aria-describedby");

  if (!describedBy) {
    return "";
  }

  const errorId = describedBy.split(" ").find((id) => id.endsWith("-error"));
  if (!errorId) {
    return "";
  }

  return (await dialog.locator(`#${errorId}`).textContent())?.trim() ?? "";
}

export async function expectSuccessToast(page: Page, message: string): Promise<void> {
  await expect(page.getByRole("status").filter({ hasText: message })).toBeVisible();
}

export async function expectErrorToast(page: Page, message: string): Promise<void> {
  await expect(page.getByRole("alert").filter({ hasText: message })).toBeVisible();
}

export function isProductsGet(url: string, search?: string): boolean {
  const parsed = new URL(url);
  if (!parsed.pathname.endsWith("/products")) {
    return false;
  }

  if (search === undefined) {
    return true;
  }

  return parsed.searchParams.get("search") === search;
}
