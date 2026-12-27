import { CATEGORY_SEEDS, PRODUCT_SEEDS } from './catalog.seed-data.js';

const MONEY_PATTERN = /^\d+\.\d{2}$/;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('catalog seed data', () => {
  it('uses unique category names and UUIDs', () => {
    const names = CATEGORY_SEEDS.map((category) => category.name);
    const uuids = CATEGORY_SEEDS.map((category) => category.uuid);

    expect(new Set(names).size).toBe(names.length);
    expect(new Set(uuids).size).toBe(uuids.length);
    expect(uuids.every((uuid) => UUID_PATTERN.test(uuid))).toBe(true);
  });

  it('uses unique product SKUs and UUIDs with valid money values', () => {
    const categoryUuids = new Set(CATEGORY_SEEDS.map((category) => category.uuid));
    const skus = PRODUCT_SEEDS.map((product) => product.sku);
    const uuids = PRODUCT_SEEDS.map((product) => product.uuid);

    expect(new Set(skus).size).toBe(skus.length);
    expect(new Set(uuids).size).toBe(uuids.length);

    for (const product of PRODUCT_SEEDS) {
      expect(UUID_PATTERN.test(product.uuid)).toBe(true);
      expect(categoryUuids.has(product.categoryUuid)).toBe(true);
      expect(MONEY_PATTERN.test(product.cost)).toBe(true);
      expect(MONEY_PATTERN.test(product.salePrice)).toBe(true);
      expect(MONEY_PATTERN.test(product.targetMargin)).toBe(true);
    }
  });
});
