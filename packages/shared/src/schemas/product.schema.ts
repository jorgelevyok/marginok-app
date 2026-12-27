import { z } from 'zod';
import { moneySchema, targetMarginSchema } from './money.schema.js';
import { uuidSchema } from './uuid.schema.js';

export const productNameSchema = z
  .string({ error: 'El nombre es obligatorio' })
  .trim()
  .min(1, 'El nombre es obligatorio')
  .max(160, 'El nombre no puede superar los 160 caracteres');

export const productSkuSchema = z
  .string({ error: 'El SKU es obligatorio' })
  .trim()
  .min(1, 'El SKU es obligatorio')
  .max(64, 'El SKU no puede superar los 64 caracteres');

const productWritableFields = {
  name: productNameSchema,
  sku: productSkuSchema,
  category_uuid: uuidSchema,
  cost: moneySchema,
  sale_price: moneySchema,
  target_margin: targetMarginSchema,
};

export const createProductSchema = z.strictObject({
  ...productWritableFields,
  target_margin: targetMarginSchema.default('0.00'),
});

export const updateProductSchema = z
  .strictObject(productWritableFields)
  .partial()
  .refine((value) => Object.values(value).some((field) => field !== undefined), {
    error: 'Debe enviar al menos un campo para actualizar el producto',
  });

export const productSortBySchema = z.enum(
  ['name', 'sku', 'cost', 'sale_price', 'target_margin', 'created_at'],
  { error: 'El campo de ordenamiento no es válido' },
);

export const productSortOrderSchema = z.enum(['asc', 'desc'], {
  error: 'El orden debe ser asc o desc',
});

export const marginStatusSchema = z.enum(
  ['meets', 'below', 'negative', 'undefined'],
  { error: 'El estado del margen no es válido' },
);

export const productListQuerySchema = z.object({
  search: z
    .string({ error: 'La búsqueda debe ser un texto' })
    .trim()
    .max(160, 'La búsqueda no puede superar los 160 caracteres')
    .optional(),
  category_uuid: uuidSchema.optional(),
  margin_status: marginStatusSchema.optional(),
  sort_by: productSortBySchema.default('name'),
  sort_order: productSortOrderSchema.default('asc'),
  page: z.coerce
    .number({ error: 'La página debe ser un número entero' })
    .int('La página debe ser un número entero')
    .min(1, 'La página debe ser mayor o igual a 1')
    .default(1),
  limit: z.coerce
    .number({ error: 'El límite debe ser un número entero' })
    .int('El límite debe ser un número entero')
    .min(1, 'El límite debe ser mayor o igual a 1')
    .max(100, 'El límite no puede superar 100')
    .default(20),
});

export type CreateProduct = z.infer<typeof createProductSchema>;
export type UpdateProduct = z.infer<typeof updateProductSchema>;
export type ProductListQuery = z.infer<typeof productListQuerySchema>;
export type ProductSortBy = z.infer<typeof productSortBySchema>;
export type ProductSortOrder = z.infer<typeof productSortOrderSchema>;
export type MarginStatus = z.infer<typeof marginStatusSchema>;
