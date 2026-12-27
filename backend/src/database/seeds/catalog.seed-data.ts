export type CategorySeed = {
  uuid: string;
  name: string;
};

export type ProductSeed = {
  uuid: string;
  categoryUuid: string;
  name: string;
  sku: string;
  cost: string;
  salePrice: string;
  targetMargin: string;
};

export const CATEGORY_SEEDS: readonly CategorySeed[] = [
  { uuid: '11111111-1111-4111-8111-111111111101', name: 'Almacén' },
  { uuid: '11111111-1111-4111-8111-111111111102', name: 'Lácteos' },
  { uuid: '11111111-1111-4111-8111-111111111103', name: 'Bebidas' },
  { uuid: '11111111-1111-4111-8111-111111111104', name: 'Limpieza' },
  { uuid: '11111111-1111-4111-8111-111111111105', name: 'Panadería' },
  { uuid: '11111111-1111-4111-8111-111111111106', name: 'Fiambres' },
  { uuid: '11111111-1111-4111-8111-111111111107', name: 'Golosinas' },
  { uuid: '11111111-1111-4111-8111-111111111108', name: 'Perfumería' },
];

export const PRODUCT_SEEDS: readonly ProductSeed[] = [
  {
    uuid: '22222222-2222-4222-8222-222222222201',
    categoryUuid: '11111111-1111-4111-8111-111111111101',
    name: 'Yerba mate Playadito 1 kg',
    sku: 'ALM-YER-PLAY-1KG',
    cost: '2850.00',
    salePrice: '3990.00',
    targetMargin: '28.00',
  },
  {
    uuid: '22222222-2222-4222-8222-222222222202',
    categoryUuid: '11111111-1111-4111-8111-111111111101',
    name: 'Aceite de girasol Cocinero 900 ml',
    sku: 'ALM-ACE-COC-900',
    cost: '1680.50',
    salePrice: '2299.00',
    targetMargin: '27.00',
  },
  {
    uuid: '22222222-2222-4222-8222-222222222203',
    categoryUuid: '11111111-1111-4111-8111-111111111101',
    name: 'Azúcar Ledesma 1 kg',
    sku: 'ALM-AZU-LED-1KG',
    cost: '980.00',
    salePrice: '1350.00',
    targetMargin: '27.00',
  },
  {
    uuid: '22222222-2222-4222-8222-222222222204',
    categoryUuid: '11111111-1111-4111-8111-111111111102',
    name: 'Leche entera La Serenísima 1 L',
    sku: 'LAC-LEC-SER-1L',
    cost: '1120.00',
    salePrice: '1490.00',
    targetMargin: '25.00',
  },
  {
    uuid: '22222222-2222-4222-8222-222222222205',
    categoryUuid: '11111111-1111-4111-8111-111111111102',
    name: 'Queso cremoso por kg',
    sku: 'LAC-QUE-CREM-KG',
    cost: '6450.00',
    salePrice: '8990.00',
    targetMargin: '28.00',
  },
  {
    uuid: '22222222-2222-4222-8222-222222222206',
    categoryUuid: '11111111-1111-4111-8111-111111111102',
    name: 'Dulce de leche Havanna 450 g',
    sku: 'LAC-DDL-HAV-450',
    cost: '3120.75',
    salePrice: '4590.00',
    targetMargin: '32.00',
  },
  {
    uuid: '22222222-2222-4222-8222-222222222207',
    categoryUuid: '11111111-1111-4111-8111-111111111103',
    name: 'Gaseosa Coca-Cola 2.25 L',
    sku: 'BEB-GAS-COCA-225',
    cost: '1890.00',
    salePrice: '2650.00',
    targetMargin: '29.00',
  },
  {
    uuid: '22222222-2222-4222-8222-222222222208',
    categoryUuid: '11111111-1111-4111-8111-111111111103',
    name: 'Fernet Branca 750 ml',
    sku: 'BEB-FER-BRA-750',
    cost: '8750.00',
    salePrice: '11990.00',
    targetMargin: '27.00',
  },
  {
    uuid: '22222222-2222-4222-8222-222222222209',
    categoryUuid: '11111111-1111-4111-8111-111111111103',
    name: 'Agua mineral Villavicencio 2 L',
    sku: 'BEB-AGU-VIL-2L',
    cost: '740.00',
    salePrice: '1090.00',
    targetMargin: '32.00',
  },
  {
    uuid: '22222222-2222-4222-8222-222222222210',
    categoryUuid: '11111111-1111-4111-8111-111111111104',
    name: 'Jabón en polvo Skip 800 g',
    sku: 'LIM-JAB-SKIP-800',
    cost: '3560.00',
    salePrice: '4890.00',
    targetMargin: '27.00',
  },
  {
    uuid: '22222222-2222-4222-8222-222222222211',
    categoryUuid: '11111111-1111-4111-8111-111111111104',
    name: 'Lavandina Ayudín 1 L',
    sku: 'LIM-LAV-AYU-1L',
    cost: '890.25',
    salePrice: '1290.00',
    targetMargin: '31.00',
  },
  {
    uuid: '22222222-2222-4222-8222-222222222212',
    categoryUuid: '11111111-1111-4111-8111-111111111105',
    name: 'Pan lactal Bimbo 560 g',
    sku: 'PAN-LAC-BIM-560',
    cost: '1780.00',
    salePrice: '2450.00',
    targetMargin: '27.00',
  },
  {
    uuid: '22222222-2222-4222-8222-222222222213',
    categoryUuid: '11111111-1111-4111-8111-111111111105',
    name: 'Facturas surtidas por docena',
    sku: 'PAN-FAC-SUR-DOC',
    cost: '4200.00',
    salePrice: '6500.00',
    targetMargin: '35.00',
  },
  {
    uuid: '22222222-2222-4222-8222-222222222214',
    categoryUuid: '11111111-1111-4111-8111-111111111106',
    name: 'Jamón cocido Paladini por kg',
    sku: 'FIA-JAM-PAL-KG',
    cost: '7890.00',
    salePrice: '10990.00',
    targetMargin: '28.00',
  },
  {
    uuid: '22222222-2222-4222-8222-222222222215',
    categoryUuid: '11111111-1111-4111-8111-111111111106',
    name: 'Salame tandilero por kg',
    sku: 'FIA-SAL-TAN-KG',
    cost: '9340.50',
    salePrice: '12990.00',
    targetMargin: '28.00',
  },
  {
    uuid: '22222222-2222-4222-8222-222222222216',
    categoryUuid: '11111111-1111-4111-8111-111111111107',
    name: 'Galletitas Oreo 117 g',
    sku: 'GOL-GAL-OREO-117',
    cost: '980.00',
    salePrice: '1450.00',
    targetMargin: '32.00',
  },
  {
    uuid: '22222222-2222-4222-8222-222222222217',
    categoryUuid: '11111111-1111-4111-8111-111111111107',
    name: 'Alfajor Havanna chocolate 70 g',
    sku: 'GOL-ALF-HAV-70',
    cost: '1250.00',
    salePrice: '1890.00',
    targetMargin: '34.00',
  },
  {
    uuid: '22222222-2222-4222-8222-222222222218',
    categoryUuid: '11111111-1111-4111-8111-111111111108',
    name: 'Shampoo Plusbelle 1 L',
    sku: 'PER-SHA-PLU-1L',
    cost: '2140.00',
    salePrice: '2990.00',
    targetMargin: '28.00',
  },
  {
    uuid: '22222222-2222-4222-8222-222222222219',
    categoryUuid: '11111111-1111-4111-8111-111111111108',
    name: 'Jabón de tocador Lux 125 g',
    sku: 'PER-JAB-LUX-125',
    cost: '620.00',
    salePrice: '890.00',
    targetMargin: '30.00',
  },
];
