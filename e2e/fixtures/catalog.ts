export const ALMACEN_UUID = "11111111-1111-4111-8111-111111111101";
export const LACTEOS_UUID = "11111111-1111-4111-8111-111111111102";

export const ACEITE = {
  uuid: "22222222-2222-4222-8222-222222222202",
  name: "Aceite de girasol Cocinero 900 ml",
  sku: "ALM-ACE-COC-900",
  cost: "1680.50",
  salePrice: "2299.00",
  targetMargin: "27.00",
  profit: "618.50",
  currentMargin: "26.90",
} as const;

export const YERBA = {
  uuid: "22222222-2222-4222-8222-222222222201",
  name: "Yerba mate Playadito 1 kg",
  sku: "ALM-YER-PLAY-1KG",
} as const;

export const SIMULATOR_PRODUCT = {
  uuid: "22222222-2222-4222-8222-222222222220",
  name: "Producto simulador E2E",
  sku: "E2E-SIM-001",
  cost: "10000.00",
  salePrice: "13000.00",
  targetMargin: "30.00",
} as const;

export const LOSS_PRODUCT = {
  uuid: "22222222-2222-4222-8222-222222222221",
  name: "Producto con pérdida E2E",
  sku: "E2E-LOSS-001",
} as const;

export const SEEDED_PRODUCT_COUNT = 21;
export const DEFAULT_PAGE_SIZE = 10;
