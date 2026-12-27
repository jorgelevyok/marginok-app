import { describe, expect, it } from 'vitest';
import {
  createProductSchema,
  productListQuerySchema,
  updateProductSchema,
  uuidSchema,
} from './index.js';

const validProduct = {
  name: 'Yerba mate Playadito 1 kg',
  sku: 'ALM-YER-PLAY-1KG',
  category_uuid: '11111111-1111-4111-8111-111111111101',
  cost: '2850.00',
  sale_price: 3990,
  target_margin: '28.5',
};

function messagesOf(result: { success: false; error: { issues: Array<{ message: string }> } }): string[] {
  return result.error.issues.map((issue) => issue.message);
}

describe('uuidSchema', () => {
  it('accepts a valid public UUID', () => {
    expect(uuidSchema.parse('11111111-1111-4111-8111-111111111101')).toBe(
      '11111111-1111-4111-8111-111111111101',
    );
  });

  it('rejects an invalid UUID with a Spanish message', () => {
    const result = uuidSchema.safeParse('categoria-1');

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(messagesOf(result)).toContain('El identificador debe ser un UUID válido');
    }
  });
});

describe('createProductSchema', () => {
  it('accepts a valid product and normalizes money and margin', () => {
    expect(createProductSchema.parse(validProduct)).toEqual({
      name: 'Yerba mate Playadito 1 kg',
      sku: 'ALM-YER-PLAY-1KG',
      category_uuid: '11111111-1111-4111-8111-111111111101',
      cost: '2850.00',
      sale_price: '3990.00',
      target_margin: '28.50',
    });
  });

  it('defaults target_margin to 0.00 when omitted', () => {
    const withoutMargin = {
      name: validProduct.name,
      sku: validProduct.sku,
      category_uuid: validProduct.category_uuid,
      cost: validProduct.cost,
      sale_price: validProduct.sale_price,
    };

    expect(createProductSchema.parse(withoutMargin).target_margin).toBe('0.00');
  });

  it('rejects a blank name', () => {
    const result = createProductSchema.safeParse({ ...validProduct, name: '   ' });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(messagesOf(result)).toContain('El nombre es obligatorio');
    }
  });

  it('rejects a name longer than the entity limit', () => {
    const result = createProductSchema.safeParse({
      ...validProduct,
      name: 'A'.repeat(161),
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(messagesOf(result)).toContain(
        'El nombre no puede superar los 160 caracteres',
      );
    }
  });

  it('rejects a SKU longer than the entity limit', () => {
    const result = createProductSchema.safeParse({
      ...validProduct,
      sku: 'S'.repeat(65),
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(messagesOf(result)).toContain(
        'El SKU no puede superar los 64 caracteres',
      );
    }
  });

  it('rejects an invalid category UUID', () => {
    const result = createProductSchema.safeParse({
      ...validProduct,
      category_uuid: 'almacen',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(messagesOf(result)).toContain('El identificador debe ser un UUID válido');
    }
  });

  it('rejects a negative cost', () => {
    const result = createProductSchema.safeParse({
      ...validProduct,
      cost: '-1.00',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(messagesOf(result)).toContain('El valor monetario no puede ser negativo');
    }
  });

  it('rejects a sale price with more than two decimals', () => {
    const result = createProductSchema.safeParse({
      ...validProduct,
      sale_price: '10.999',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(messagesOf(result)).toContain(
        'El valor monetario debe ser mayor o igual a 0, con hasta 10 dígitos enteros y 2 decimales',
      );
    }
  });

  it('rejects a target margin of 100 or more', () => {
    const result = createProductSchema.safeParse({
      ...validProduct,
      target_margin: 100,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(messagesOf(result)).toContain(
        'El margen deseado debe ser mayor o igual a 0 y menor a 100, con hasta 2 decimales',
      );
    }
  });

  it('rejects a negative target margin', () => {
    const result = createProductSchema.safeParse({
      ...validProduct,
      target_margin: '-0.01',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(messagesOf(result)).toContain(
        'El margen deseado debe ser mayor o igual a 0 y menor a 100',
      );
    }
  });

  it('rejects unknown fields', () => {
    const result = createProductSchema.safeParse({
      ...validProduct,
      stock: 10,
    });

    expect(result.success).toBe(false);
  });
});

describe('updateProductSchema', () => {
  it('accepts a partial update', () => {
    expect(updateProductSchema.parse({ sale_price: '4100.5' })).toEqual({
      sale_price: '4100.50',
    });
  });

  it('rejects an empty update', () => {
    const result = updateProductSchema.safeParse({});

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(messagesOf(result)).toContain(
        'Debe enviar al menos un campo para actualizar el producto',
      );
    }
  });

  it('rejects an invalid partial field', () => {
    const result = updateProductSchema.safeParse({ sku: '' });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(messagesOf(result)).toContain('El SKU es obligatorio');
    }
  });
});

describe('productListQuerySchema', () => {
  it('applies search, filter, sorting and pagination defaults', () => {
    expect(productListQuerySchema.parse({})).toEqual({
      sort_by: 'name',
      sort_order: 'asc',
      page: 1,
      limit: 20,
    });
  });

  it('coerces pagination values from query strings', () => {
    expect(
      productListQuerySchema.parse({
        search: '  yerba  ',
        category_uuid: '11111111-1111-4111-8111-111111111101',
        sort_by: 'sale_price',
        sort_order: 'desc',
        page: '2',
        limit: '10',
      }),
    ).toEqual({
      search: 'yerba',
      category_uuid: '11111111-1111-4111-8111-111111111101',
      sort_by: 'sale_price',
      sort_order: 'desc',
      page: 2,
      limit: 10,
    });
  });

  it('rejects an invalid category filter UUID', () => {
    const result = productListQuerySchema.safeParse({
      category_uuid: 'lacteos',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(messagesOf(result)).toContain('El identificador debe ser un UUID válido');
    }
  });

  it('rejects an invalid sort field', () => {
    const result = productListQuerySchema.safeParse({ sort_by: 'stock' });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(messagesOf(result)).toContain('El campo de ordenamiento no es válido');
    }
  });

  it('rejects a page lower than 1', () => {
    const result = productListQuerySchema.safeParse({ page: '0' });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(messagesOf(result)).toContain('La página debe ser mayor o igual a 1');
    }
  });

  it('rejects a limit greater than 100', () => {
    const result = productListQuerySchema.safeParse({ limit: '101' });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(messagesOf(result)).toContain('El límite no puede superar 100');
    }
  });
});
