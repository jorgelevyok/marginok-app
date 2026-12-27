import { calculateProductMetrics } from "@marginok/shared";
import type { Category, Product } from "../api/contracts";

type ProductFixtureInput = {
  uuid: string;
  categoryUuid: string;
  name: string;
  sku: string;
  cost: string;
  salePrice: string;
  targetMargin: string;
};

const FIXTURE_TIMESTAMP = "2026-01-15T12:00:00.000Z";

export const CATEGORY_FIXTURES: readonly Category[] = [
  {
    uuid: "11111111-1111-4111-8111-111111111101",
    name: "Almacén",
    created_at: FIXTURE_TIMESTAMP,
    updated_at: FIXTURE_TIMESTAMP,
  },
  {
    uuid: "11111111-1111-4111-8111-111111111102",
    name: "Lácteos",
    created_at: FIXTURE_TIMESTAMP,
    updated_at: FIXTURE_TIMESTAMP,
  },
  {
    uuid: "11111111-1111-4111-8111-111111111103",
    name: "Bebidas",
    created_at: FIXTURE_TIMESTAMP,
    updated_at: FIXTURE_TIMESTAMP,
  },
  {
    uuid: "11111111-1111-4111-8111-111111111104",
    name: "Limpieza",
    created_at: FIXTURE_TIMESTAMP,
    updated_at: FIXTURE_TIMESTAMP,
  },
  {
    uuid: "11111111-1111-4111-8111-111111111105",
    name: "Panadería",
    created_at: FIXTURE_TIMESTAMP,
    updated_at: FIXTURE_TIMESTAMP,
  },
  {
    uuid: "11111111-1111-4111-8111-111111111106",
    name: "Fiambres",
    created_at: FIXTURE_TIMESTAMP,
    updated_at: FIXTURE_TIMESTAMP,
  },
  {
    uuid: "11111111-1111-4111-8111-111111111107",
    name: "Golosinas",
    created_at: FIXTURE_TIMESTAMP,
    updated_at: FIXTURE_TIMESTAMP,
  },
  {
    uuid: "11111111-1111-4111-8111-111111111108",
    name: "Perfumería",
    created_at: FIXTURE_TIMESTAMP,
    updated_at: FIXTURE_TIMESTAMP,
  },
];

const PRODUCT_INPUTS: readonly ProductFixtureInput[] = [
  {
    uuid: "22222222-2222-4222-8222-222222222201",
    categoryUuid: "11111111-1111-4111-8111-111111111101",
    name: "Yerba mate Playadito 1 kg",
    sku: "ALM-YER-PLAY-1KG",
    cost: "2850.00",
    salePrice: "3990.00",
    targetMargin: "28.00",
  },
  {
    uuid: "22222222-2222-4222-8222-222222222202",
    categoryUuid: "11111111-1111-4111-8111-111111111101",
    name: "Aceite de girasol Cocinero 900 ml",
    sku: "ALM-ACE-COC-900",
    cost: "1680.50",
    salePrice: "2299.00",
    targetMargin: "27.00",
  },
  {
    uuid: "22222222-2222-4222-8222-222222222203",
    categoryUuid: "11111111-1111-4111-8111-111111111101",
    name: "Azúcar Ledesma 1 kg",
    sku: "ALM-AZU-LED-1KG",
    cost: "980.00",
    salePrice: "1350.00",
    targetMargin: "27.00",
  },
  {
    uuid: "22222222-2222-4222-8222-222222222204",
    categoryUuid: "11111111-1111-4111-8111-111111111102",
    name: "Leche entera La Serenísima 1 L",
    sku: "LAC-LEC-SER-1L",
    cost: "1120.00",
    salePrice: "1490.00",
    targetMargin: "25.00",
  },
  {
    uuid: "22222222-2222-4222-8222-222222222205",
    categoryUuid: "11111111-1111-4111-8111-111111111102",
    name: "Queso cremoso por kg",
    sku: "LAC-QUE-CREM-KG",
    cost: "6450.00",
    salePrice: "8990.00",
    targetMargin: "28.00",
  },
  {
    uuid: "22222222-2222-4222-8222-222222222206",
    categoryUuid: "11111111-1111-4111-8111-111111111102",
    name: "Dulce de leche Havanna 450 g",
    sku: "LAC-DDL-HAV-450",
    cost: "3120.75",
    salePrice: "4590.00",
    targetMargin: "32.00",
  },
  {
    uuid: "22222222-2222-4222-8222-222222222207",
    categoryUuid: "11111111-1111-4111-8111-111111111103",
    name: "Gaseosa Coca-Cola 2.25 L",
    sku: "BEB-GAS-COCA-225",
    cost: "1890.00",
    salePrice: "2650.00",
    targetMargin: "29.00",
  },
  {
    uuid: "22222222-2222-4222-8222-222222222208",
    categoryUuid: "11111111-1111-4111-8111-111111111103",
    name: "Fernet Branca 750 ml",
    sku: "BEB-FER-BRA-750",
    cost: "8750.00",
    salePrice: "11990.00",
    targetMargin: "27.00",
  },
  {
    uuid: "22222222-2222-4222-8222-222222222209",
    categoryUuid: "11111111-1111-4111-8111-111111111103",
    name: "Agua mineral Villavicencio 2 L",
    sku: "BEB-AGU-VIL-2L",
    cost: "740.00",
    salePrice: "1090.00",
    targetMargin: "32.00",
  },
  {
    uuid: "22222222-2222-4222-8222-222222222210",
    categoryUuid: "11111111-1111-4111-8111-111111111104",
    name: "Jabón en polvo Skip 800 g",
    sku: "LIM-JAB-SKIP-800",
    cost: "3560.00",
    salePrice: "4890.00",
    targetMargin: "27.00",
  },
  {
    uuid: "22222222-2222-4222-8222-222222222211",
    categoryUuid: "11111111-1111-4111-8111-111111111104",
    name: "Lavandina Ayudín 1 L",
    sku: "LIM-LAV-AYU-1L",
    cost: "890.25",
    salePrice: "1290.00",
    targetMargin: "31.00",
  },
  {
    uuid: "22222222-2222-4222-8222-222222222212",
    categoryUuid: "11111111-1111-4111-8111-111111111105",
    name: "Pan lactal Bimbo 560 g",
    sku: "PAN-LAC-BIM-560",
    cost: "1780.00",
    salePrice: "2450.00",
    targetMargin: "27.00",
  },
  {
    uuid: "22222222-2222-4222-8222-222222222213",
    categoryUuid: "11111111-1111-4111-8111-111111111105",
    name: "Facturas surtidas por docena",
    sku: "PAN-FAC-SUR-DOC",
    cost: "4200.00",
    salePrice: "6500.00",
    targetMargin: "35.00",
  },
  {
    uuid: "22222222-2222-4222-8222-222222222214",
    categoryUuid: "11111111-1111-4111-8111-111111111106",
    name: "Jamón cocido Paladini por kg",
    sku: "FIA-JAM-PAL-KG",
    cost: "7890.00",
    salePrice: "10990.00",
    targetMargin: "28.00",
  },
  {
    uuid: "22222222-2222-4222-8222-222222222215",
    categoryUuid: "11111111-1111-4111-8111-111111111106",
    name: "Salame tandilero por kg",
    sku: "FIA-SAL-TAN-KG",
    cost: "9340.50",
    salePrice: "12990.00",
    targetMargin: "28.00",
  },
  {
    uuid: "22222222-2222-4222-8222-222222222216",
    categoryUuid: "11111111-1111-4111-8111-111111111107",
    name: "Galletitas Oreo 117 g",
    sku: "GOL-GAL-OREO-117",
    cost: "980.00",
    salePrice: "1450.00",
    targetMargin: "32.00",
  },
  {
    uuid: "22222222-2222-4222-8222-222222222217",
    categoryUuid: "11111111-1111-4111-8111-111111111107",
    name: "Alfajor Havanna chocolate 70 g",
    sku: "GOL-ALF-HAV-70",
    cost: "1250.00",
    salePrice: "1890.00",
    targetMargin: "34.00",
  },
  {
    uuid: "22222222-2222-4222-8222-222222222218",
    categoryUuid: "11111111-1111-4111-8111-111111111108",
    name: "Shampoo Plusbelle 1 L",
    sku: "PER-SHA-PLU-1L",
    cost: "2140.00",
    salePrice: "2990.00",
    targetMargin: "28.00",
  },
  {
    uuid: "22222222-2222-4222-8222-222222222219",
    categoryUuid: "11111111-1111-4111-8111-111111111108",
    name: "Jabón de tocador Lux 125 g",
    sku: "PER-JAB-LUX-125",
    cost: "620.00",
    salePrice: "890.00",
    targetMargin: "30.00",
  },
  {
    uuid: "22222222-2222-4222-8222-222222222220",
    categoryUuid: "11111111-1111-4111-8111-111111111105",
    name: "Pan francés por kg",
    sku: "PAN-FRA-KG",
    cost: "1800.00",
    salePrice: "2200.00",
    targetMargin: "30.00",
  },
  {
    uuid: "22222222-2222-4222-8222-222222222221",
    categoryUuid: "11111111-1111-4111-8111-111111111106",
    name: "Carne picada común por kg",
    sku: "FIA-CAR-PIC-KG",
    cost: "6200.00",
    salePrice: "5490.00",
    targetMargin: "25.00",
  },
  {
    uuid: "22222222-2222-4222-8222-222222222222",
    categoryUuid: "11111111-1111-4111-8111-111111111101",
    name: "Harina 000 Cañuelas 1 kg",
    sku: "ALM-HAR-CAN-1KG",
    cost: "740.00",
    salePrice: "0.00",
    targetMargin: "22.00",
  },
  {
    uuid: "22222222-2222-4222-8222-222222222223",
    categoryUuid: "11111111-1111-4111-8111-111111111104",
    name: "Detergente Magistral 500 ml",
    sku: "LIM-DET-MAG-500",
    cost: "980.00",
    salePrice: "1190.00",
    targetMargin: "28.00",
  },
];

function getCategory(categoryUuid: string): Category {
  const category = CATEGORY_FIXTURES.find((item) => item.uuid === categoryUuid);

  if (!category) {
    throw new Error(`No existe la categoría ${categoryUuid} en los fixtures`);
  }

  return category;
}

function toProductFixture(input: ProductFixtureInput): Product {
  const category = getCategory(input.categoryUuid);
  const metrics = calculateProductMetrics({
    cost: input.cost,
    salePrice: input.salePrice,
    targetMargin: input.targetMargin,
  });

  return {
    uuid: input.uuid,
    name: input.name,
    sku: input.sku,
    cost: input.cost,
    sale_price: input.salePrice,
    target_margin: input.targetMargin,
    ...metrics,
    category: {
      uuid: category.uuid,
      name: category.name,
    },
    created_at: FIXTURE_TIMESTAMP,
    updated_at: FIXTURE_TIMESTAMP,
  };
}

export const PRODUCT_FIXTURES: readonly Product[] =
  PRODUCT_INPUTS.map(toProductFixture);
