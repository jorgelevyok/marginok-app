import type { ProductSeed } from './seeds/catalog.seed-data.js';

export const E2E_PRODUCT_SEEDS: readonly ProductSeed[] = [
  {
    uuid: '22222222-2222-4222-8222-222222222220',
    categoryUuid: '11111111-1111-4111-8111-111111111101',
    name: 'Producto simulador E2E',
    sku: 'E2E-SIM-001',
    cost: '10000.00',
    salePrice: '13000.00',
    targetMargin: '30.00',
  },
  {
    uuid: '22222222-2222-4222-8222-222222222221',
    categoryUuid: '11111111-1111-4111-8111-111111111106',
    name: 'Producto con pérdida E2E',
    sku: 'E2E-LOSS-001',
    cost: '2000.00',
    salePrice: '1500.00',
    targetMargin: '20.00',
  },
];
