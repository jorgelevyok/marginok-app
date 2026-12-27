import { z } from 'zod';

const MONEY_PATTERN = /^(?:0|[1-9]\d{0,9})(?:\.\d{1,2})?$/;
const TARGET_MARGIN_PATTERN = /^(?:0|[1-9]\d?)(?:\.\d{1,2})?$/;

function toDecimalString(value: string | number): string {
  return typeof value === 'number' ? String(value) : value.trim();
}

function normalizeDecimal(value: string): string {
  const [integerPart, fraction = ''] = value.split('.');
  return `${integerPart}.${fraction.padEnd(2, '0')}`;
}

function parseDecimalInput(
  value: string | number,
  ctx: z.RefinementCtx,
  invalidMessage: string,
): string | undefined {
  if (typeof value === 'number' && !Number.isFinite(value)) {
    ctx.addIssue({
      code: 'custom',
      message: invalidMessage,
    });
    return undefined;
  }

  const raw = toDecimalString(value);

  if (raw.length === 0) {
    ctx.addIssue({
      code: 'custom',
      message: invalidMessage,
    });
    return undefined;
  }

  return raw;
}

export const moneySchema = z
  .union(
    [
      z.string({ error: 'El valor monetario debe ser un número válido' }),
      z.number({ error: 'El valor monetario debe ser un número válido' }),
    ],
    { error: 'El valor monetario debe ser un número válido' },
  )
  .superRefine((value, ctx) => {
    const raw = parseDecimalInput(
      value,
      ctx,
      'El valor monetario debe ser un número válido',
    );

    if (raw === undefined) {
      return;
    }

    if (raw.startsWith('-') || (typeof value === 'number' && value < 0)) {
      ctx.addIssue({
        code: 'custom',
        message: 'El valor monetario no puede ser negativo',
      });
      return;
    }

    if (!MONEY_PATTERN.test(raw)) {
      ctx.addIssue({
        code: 'custom',
        message:
          'El valor monetario debe ser mayor o igual a 0, con hasta 10 dígitos enteros y 2 decimales',
      });
    }
  })
  .transform((value) => normalizeDecimal(toDecimalString(value)));

export const targetMarginSchema = z
  .union(
    [
      z.string({ error: 'El margen deseado debe ser un número válido' }),
      z.number({ error: 'El margen deseado debe ser un número válido' }),
    ],
    { error: 'El margen deseado debe ser un número válido' },
  )
  .superRefine((value, ctx) => {
    const raw = parseDecimalInput(
      value,
      ctx,
      'El margen deseado debe ser un número válido',
    );

    if (raw === undefined) {
      return;
    }

    if (raw.startsWith('-') || (typeof value === 'number' && value < 0)) {
      ctx.addIssue({
        code: 'custom',
        message: 'El margen deseado debe ser mayor o igual a 0 y menor a 100',
      });
      return;
    }

    if (!TARGET_MARGIN_PATTERN.test(raw)) {
      ctx.addIssue({
        code: 'custom',
        message:
          'El margen deseado debe ser mayor o igual a 0 y menor a 100, con hasta 2 decimales',
      });
      return;
    }

    if (Number(raw) >= 100) {
      ctx.addIssue({
        code: 'custom',
        message: 'El margen deseado debe ser mayor o igual a 0 y menor a 100',
      });
    }
  })
  .transform((value) => normalizeDecimal(toDecimalString(value)));

export type Money = z.infer<typeof moneySchema>;
export type TargetMargin = z.infer<typeof targetMarginSchema>;
