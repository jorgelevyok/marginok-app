import { SIMULATOR_PRODUCT } from "../fixtures/catalog";
import { expect, test } from "../fixtures/test";
import { getProduct } from "../helpers/api";
import { formatMoney, formatPercent } from "../helpers/format";
import { expectSuccessToast, productRow } from "../helpers/ui";

test.describe("Simulador de inflación", () => {
  test("simula un aumento del 15% sin persistir hasta confirmar", async ({
    page,
    request,
  }) => {
    await page.goto("/simulator");
    await expect(page.getByRole("heading", { name: "Simulador de inflación" })).toBeVisible();
    await page.getByLabel("Buscar producto").fill(SIMULATOR_PRODUCT.sku);
    await page.getByLabel("Producto", { exact: true }).selectOption(SIMULATOR_PRODUCT.uuid);

    await expect(page.getByText(formatMoney(SIMULATOR_PRODUCT.cost)).first()).toBeVisible();
    await page.getByRole("button", { name: "15%" }).click();
    await expect(page.getByLabel("Porcentaje estimado de aumento del costo")).toHaveValue("15");

    await expect(page.getByText("Costo actualizado")).toBeVisible();
    await expect(page.getByText(formatMoney("11500.00")).first()).toBeVisible();
    await expect(page.getByText(formatMoney("3000.00")).first()).toBeVisible();
    await expect(page.getByText(formatMoney("1500.00")).first()).toBeVisible();
    await expect(page.getByText(formatPercent("23.08")).first()).toBeVisible();
    await expect(page.getByText(formatPercent("11.54")).first()).toBeVisible();
    await expect(page.getByText(formatMoney("16428.58")).first()).toBeVisible();
    await expect(page.getByText(formatMoney("3428.58")).first()).toBeVisible();
    await expect(
      page.getByText("Si mantenés el precio actual, el margen queda por debajo del objetivo."),
    ).toBeVisible();

    await page.getByLabel("Margen de ganancia deseado").fill("35");
    await expect(page.getByLabel("Margen de ganancia deseado")).toHaveValue("35");
    await page.getByRole("button", { name: "Restablecer parámetros" }).click();
    await expect(page.getByLabel("Porcentaje estimado de aumento del costo")).toHaveValue("");
    await expect(page.getByLabel("Margen de ganancia deseado")).toHaveValue(SIMULATOR_PRODUCT.targetMargin);

    await page.getByRole("button", { name: "15%" }).click();
    await page.getByRole("button", { name: "Confirmar simulación" }).click();
    await expect(page.getByRole("button", { name: "Aplicar nuevos valores" })).toBeEnabled();

    const unchanged = await getProduct(request, SIMULATOR_PRODUCT.uuid);
    expect(unchanged.product?.cost).toBe(SIMULATOR_PRODUCT.cost);
    expect(unchanged.product?.sale_price).toBe(SIMULATOR_PRODUCT.salePrice);

    await page.getByRole("button", { name: "Aplicar nuevos valores" }).click();
    const applyDialog = page.getByRole("dialog", { name: "Aplicar nuevos valores" });
    await expect(applyDialog).toBeVisible();
    await applyDialog.getByRole("button", { name: "Cancelar" }).click();
    await expect(applyDialog).toBeHidden();

    const stillUnchanged = await getProduct(request, SIMULATOR_PRODUCT.uuid);
    expect(stillUnchanged.product?.cost).toBe(SIMULATOR_PRODUCT.cost);

    await page.getByRole("button", { name: "Aplicar nuevos valores" }).click();
    await page.getByLabel("Actualizar el costo y el precio sugerido").check();
    await page.getByRole("dialog", { name: "Aplicar nuevos valores" }).getByRole("button", { name: "Aplicar nuevos valores" }).click();
    await expectSuccessToast(page, "Valores simulados aplicados correctamente.");

    await page.goto(`/products?search=${SIMULATOR_PRODUCT.sku}`);
    await expect(productRow(page, SIMULATOR_PRODUCT.name)).toContainText(formatMoney("11500.00"));
    await expect(productRow(page, SIMULATOR_PRODUCT.name)).toContainText(formatMoney("16428.58"));

    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: "Resumen" })).toBeVisible();
    await expect(page.getByLabel("Indicadores principales")).toBeVisible();

    await page.reload();
    await page.goto(`/products?search=${SIMULATOR_PRODUCT.sku}`);
    await expect(productRow(page, SIMULATOR_PRODUCT.name)).toContainText(formatMoney("16428.58"));

    const persisted = await getProduct(request, SIMULATOR_PRODUCT.uuid);
    expect(persisted.product?.cost).toBe("11500.00");
    expect(persisted.product?.sale_price).toBe("16428.58");
  });
});
