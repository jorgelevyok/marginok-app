import { z } from 'zod';
import { targetMarginSchema } from './money.schema.js';

const PERCENTAGE_PATTERN = /^(?:0|[1-9]\d{0,5})(?:\.\d{1,2})?$/;

function toDecimalString(value: string | number): string {
  return typeof value === 'number' ? String(value) : value.trim();
}

function normalizeDecimal(value: string): string {
  const [integerPart, fraction = ''] = value.split('.');
  return `${integerPart}.${fraction.padEnd(2, '0')}`;
}

export const inflationPercentageSchema = z
  .union(
    [
      z.string({ error: 'El porcentaje de inflación debe ser un número válido' }),
      z.number({ error: 'El porcentaje de inflación debe ser un número válido' }),
    ],
    { error: 'El porcentaje de inflación debe ser un número válido' },
  )
  .superRefine((value, ctx) => {
    if (typeof value === 'number' && !Number.isFinite(value)) {
      ctx.addIssue({
        code: 'custom',
        message: 'El porcentaje de inflación debe ser un número válido',
      });
      return;
    }

    const raw = toDecimalString(value);

    if (raw.length === 0) {
      ctx.addIssue({
        code: 'custom',
        message: 'El porcentaje de inflación es obligatorio',
      });
      return;
    }

    if (raw.startsWith('-') || (typeof value === 'number' && value < 0)) {
      ctx.addIssue({
        code: 'custom',
        message: 'El porcentaje de inflación no puede ser negativo',
      });
      return;
    }

    if (!PERCENTAGE_PATTERN.test(raw)) {
      ctx.addIssue({
        code: 'custom',
        message:
          'El porcentaje de inflación debe ser mayor o igual a 0, con hasta 2 decimales',
      });
    }
  })
  .transform((value) => normalizeDecimal(toDecimalString(value)));

export const simulateProductSchema = z.strictObject({
  inflation_percentage: inflationPercentageSchema,
  target_margin: targetMarginSchema.optional(),
});

export type InflationPercentage = z.infer<typeof inflationPercentageSchema>;
export type SimulateProduct = z.infer<typeof simulateProductSchema>;
