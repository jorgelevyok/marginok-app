import {
  createProductSchema,
  productListQuerySchema,
  simulateProductSchema,
  updateProductSchema,
  uuidSchema,
} from '@marginok/shared';

const MONEY_PATTERN = /^-?\d+\.\d{2}$/;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function zodMessages(
  schema:
    | typeof createProductSchema
    | typeof updateProductSchema
    | typeof productListQuerySchema
    | typeof simulateProductSchema
    | typeof uuidSchema,
  value: unknown,
): string[] {
  const result = schema.safeParse(value);

  if (result.success) {
    throw new Error('Expected the shared Zod schema to reject the value');
  }

  return result.error.issues.map((issue) => issue.message);
}

export function collectKeys(value: unknown, keys = new Set<string>()): Set<string> {
  if (Array.isArray(value)) {
    for (const item of value) {
      collectKeys(item, keys);
    }
    return keys;
  }

  if (value && typeof value === 'object') {
    for (const [key, nested] of Object.entries(value)) {
      keys.add(key);
      collectKeys(nested, keys);
    }
  }

  return keys;
}

export function expectNoInternalIdentifiers(body: unknown): void {
  const keys = collectKeys(body);

  expect(keys.has('id')).toBe(false);
  expect(keys.has('categoryId')).toBe(false);
  expect(keys.has('category_id')).toBe(false);
}

export function expectSafeErrorBody(body: unknown): void {
  const serialized = JSON.stringify(body);

  expect(serialized).not.toMatch(/stack/i);
  expect(serialized).not.toMatch(/QueryFailedError/);
  expect(serialized).not.toMatch(/postgres/i);
  expect(serialized).not.toMatch(/ECONNREFUSED/);
  expect(body).toEqual(
    expect.objectContaining({
      statusCode: expect.any(Number),
      message: expect.anything(),
      error: expect.any(String),
    }),
  );
}

export function expectMoney(value: unknown): void {
  expect(typeof value).toBe('string');
  expect(value).toMatch(MONEY_PATTERN);
  expect(value).not.toBe('NaN');
  expect(value).not.toBe('Infinity');
  expect(value).not.toBe('-Infinity');
}

export function expectNullableMoney(value: unknown): void {
  if (value === null) {
    return;
  }

  expectMoney(value);
}

export function expectUuid(value: unknown): void {
  expect(typeof value).toBe('string');
  expect(value).toMatch(UUID_PATTERN);
}

export function expectProductContract(product: Record<string, unknown>): void {
  expectUuid(product.uuid);
  expect(typeof product.name).toBe('string');
  expect(typeof product.sku).toBe('string');
  expectMoney(product.cost);
  expectMoney(product.sale_price);
  expectMoney(product.target_margin);
  expectMoney(product.profit);
  expectNullableMoney(product.current_margin);
  expectNullableMoney(product.suggested_price);
  expectNullableMoney(product.markup);
  expectNullableMoney(product.price_difference);
  expect(product.category).toEqual(
    expect.objectContaining({
      uuid: expect.any(String),
      name: expect.any(String),
    }),
  );
  expect(typeof product.created_at).toBe('string');
  expect(typeof product.updated_at).toBe('string');
  expect(product).not.toHaveProperty('id');
  expect(product).not.toHaveProperty('categoryId');
}

export function expectSimulationContract(
  simulation: Record<string, unknown>,
): void {
  expectUuid(simulation.uuid);
  expectMoney(simulation.original_cost);
  expectMoney(simulation.adjusted_cost);
  expectMoney(simulation.current_sale_price);
  expectNullableMoney(simulation.suggested_price);
  expectMoney(simulation.target_margin);
  expectNullableMoney(simulation.price_difference);
  expectNullableMoney(simulation.resulting_margin);
}
