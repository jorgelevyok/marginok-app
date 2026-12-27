import { z } from 'zod';
import { uuidSchema } from './uuid.schema.js';

const decimalStringSchema = z
  .string()
  .regex(/^-?\d+\.\d{2}$/, 'El valor decimal de la respuesta no es válido');

export const productCategoryResponseSchema = z.object({
  uuid: uuidSchema,
  name: z.string().min(1),
});

export const productResponseSchema = z.object({
  uuid: uuidSchema,
  name: z.string().min(1),
  sku: z.string().min(1),
  cost: decimalStringSchema,
  sale_price: decimalStringSchema,
  target_margin: decimalStringSchema,
  profit: decimalStringSchema,
  current_margin: decimalStringSchema.nullable(),
  suggested_price: decimalStringSchema.nullable(),
  markup: decimalStringSchema.nullable(),
  price_difference: decimalStringSchema.nullable(),
  category: productCategoryResponseSchema,
  created_at: z.string().min(1),
  updated_at: z.string().min(1),
});

export const paginationMetaSchema = z.object({
  page: z.number().int().min(1),
  limit: z.number().int().min(1),
  total: z.number().int().min(0),
  totalPages: z.number().int().min(0),
});

export const productListResponseSchema = z.object({
  data: z.array(productResponseSchema),
  meta: paginationMetaSchema,
});

export const productItemResponseSchema = z.object({
  data: productResponseSchema,
});

export const productSimulationSchema = z.object({
  uuid: uuidSchema,
  original_cost: decimalStringSchema,
  adjusted_cost: decimalStringSchema,
  current_sale_price: decimalStringSchema,
  suggested_price: decimalStringSchema.nullable(),
  target_margin: decimalStringSchema,
  price_difference: decimalStringSchema.nullable(),
  resulting_margin: decimalStringSchema.nullable(),
});

export const productSimulationResponseSchema = z.object({
  data: productSimulationSchema,
});

export const categoryResponseSchema = z.object({
  uuid: uuidSchema,
  name: z.string().min(1),
  created_at: z.string().min(1),
  updated_at: z.string().min(1),
});

export const categoryListResponseSchema = z.object({
  data: z.array(categoryResponseSchema),
});

export const dashboardDistributionItemSchema = z.object({
  status: z.enum(['meets', 'below', 'negative', 'undefined']),
  count: z.number().int().min(0),
});

export const dashboardCategoryMarginSchema = z.object({
  uuid: uuidSchema,
  name: z.string().min(1),
  average_margin: decimalStringSchema.nullable(),
  product_count: z.number().int().min(0),
});

export const dashboardSummarySchema = z.object({
  total_products: z.number().int().min(0),
  average_margin: decimalStringSchema.nullable(),
  below_target_count: z.number().int().min(0),
  average_profit: decimalStringSchema.nullable(),
  distribution: z.array(dashboardDistributionItemSchema),
  categories: z.array(dashboardCategoryMarginSchema),
  review_products: z.array(productResponseSchema),
});

export const dashboardSummaryResponseSchema = z.object({
  data: dashboardSummarySchema,
});

export type ProductResponse = z.infer<typeof productResponseSchema>;
export type PaginationMeta = z.infer<typeof paginationMetaSchema>;
export type ProductListResponse = z.infer<typeof productListResponseSchema>;
export type ProductItemResponse = z.infer<typeof productItemResponseSchema>;
export type ProductSimulation = z.infer<typeof productSimulationSchema>;
export type ProductSimulationResponse = z.infer<
  typeof productSimulationResponseSchema
>;
export type CategoryResponse = z.infer<typeof categoryResponseSchema>;
export type CategoryListResponse = z.infer<typeof categoryListResponseSchema>;
export type DashboardSummary = z.infer<typeof dashboardSummarySchema>;
export type DashboardSummaryResponse = z.infer<
  typeof dashboardSummaryResponseSchema
>;
