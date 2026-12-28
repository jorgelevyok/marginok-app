import {
  calculateProductMetrics,
  createProductSchema,
  moneySchema,
  targetMarginSchema,
  type CreateProduct,
  type ProductMetrics,
  type UpdateProduct,
} from "@marginok/shared";
import type { z } from "zod";
import type { Product } from "../../api/contracts";

export type ProductFormValues = z.input<typeof createProductSchema>;

function asFormString(value: string | number | undefined): string {
  if (value === undefined) {
    return "";
  }

  return String(value);
}

export const EMPTY_PRODUCT_FORM_VALUES: ProductFormValues = {
  name: "",
  sku: "",
  category_uuid: "",
  cost: "",
  sale_price: "",
  target_margin: "",
};

export function productToFormValues(product: Product): ProductFormValues {
  return {
    name: product.name,
    sku: product.sku,
    category_uuid: product.category.uuid,
    cost: product.cost,
    sale_price: product.sale_price,
    target_margin: product.target_margin,
  };
}

export function applyProductPatchToFormValues(
  product: Product,
  input: UpdateProduct,
): ProductFormValues {
  const values = productToFormValues(product);

  return {
    name: input.name ?? values.name,
    sku: input.sku ?? values.sku,
    category_uuid: input.category_uuid ?? values.category_uuid,
    cost: input.cost ?? values.cost,
    sale_price: input.sale_price ?? values.sale_price,
    target_margin: input.target_margin ?? values.target_margin,
  };
}

export function normalizeProductFormValues(
  values: Partial<ProductFormValues>,
  fallback: ProductFormValues,
): ProductFormValues {
  return {
    name: values.name ?? fallback.name,
    sku: values.sku ?? fallback.sku,
    category_uuid: values.category_uuid ?? fallback.category_uuid,
    cost: values.cost ?? fallback.cost,
    sale_price: values.sale_price ?? fallback.sale_price,
    target_margin: values.target_margin ?? fallback.target_margin,
  };
}

export function getDirtyProductPatch(
  values: ProductFormValues,
  defaults: ProductFormValues,
): UpdateProduct {
  const patch: UpdateProduct = {};

  if (values.name !== defaults.name) {
    patch.name = values.name;
  }
  if (values.sku !== defaults.sku) {
    patch.sku = values.sku;
  }
  if (values.category_uuid !== defaults.category_uuid) {
    patch.category_uuid = values.category_uuid;
  }
  if (asFormString(values.cost) !== asFormString(defaults.cost)) {
    patch.cost = asFormString(values.cost);
  }
  if (asFormString(values.sale_price) !== asFormString(defaults.sale_price)) {
    patch.sale_price = asFormString(values.sale_price);
  }
  if (asFormString(values.target_margin) !== asFormString(defaults.target_margin)) {
    patch.target_margin = asFormString(values.target_margin);
  }

  return patch;
}

export function previewProductMetrics(
  values: Pick<ProductFormValues, "cost" | "sale_price" | "target_margin">,
): ProductMetrics | null {
  const cost = moneySchema.safeParse(asFormString(values.cost));
  const salePrice = moneySchema.safeParse(asFormString(values.sale_price));
  const targetMargin = targetMarginSchema.safeParse(
    asFormString(values.target_margin),
  );

  if (!cost.success || !salePrice.success || !targetMargin.success) {
    return null;
  }

  return calculateProductMetrics({
    cost: cost.data,
    salePrice: salePrice.data,
    targetMargin: targetMargin.data,
  });
}

export type { CreateProduct, UpdateProduct };
