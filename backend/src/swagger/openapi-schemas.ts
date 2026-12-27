type SchemaObject = {
  type?: string | string[];
  format?: string;
  description?: string;
  example?: unknown;
  pattern?: string;
  nullable?: boolean;
  required?: string[];
  properties?: Record<string, SchemaObject>;
  items?: SchemaObject;
  oneOf?: SchemaObject[];
};

const moneyProperty = (description: string, example: string): SchemaObject => ({
  type: 'string',
  description,
  example,
  pattern: '^-?\\d+\\.\\d{2}$',
});

const nullableMoneyProperty = (
  description: string,
  example: string | null,
): SchemaObject => ({
  type: 'string',
  nullable: true,
  description,
  example,
  pattern: '^-?\\d+\\.\\d{2}$',
});

export const errorResponseSchema: SchemaObject = {
  type: 'object',
  required: ['statusCode', 'message', 'error'],
  properties: {
    statusCode: { type: 'integer', example: 400 },
    message: {
      description:
        'Mensaje de error. En validaciones Zod es un arreglo con los textos exactos del esquema compartido.',
      oneOf: [
        { type: 'string', example: 'El producto no existe' },
        {
          type: 'array',
          items: { type: 'string' },
          example: [
            'El nombre es obligatorio',
            'El identificador debe ser un UUID válido',
          ],
        },
      ],
    },
    error: { type: 'string', example: 'Bad Request' },
  },
};

export const validationErrorSchema: SchemaObject = {
  type: 'object',
  required: ['statusCode', 'message', 'error'],
  properties: {
    statusCode: { type: 'integer', example: 400 },
    message: {
      type: 'array',
      items: { type: 'string' },
      description:
        'Mensajes de validación Zod, en el mismo orden y con el mismo texto que @marginok/shared.',
      example: [
        'El nombre es obligatorio',
        'El SKU es obligatorio',
        'El identificador debe ser un UUID válido',
        'El valor monetario no puede ser negativo',
      ],
    },
    error: { type: 'string', example: 'Bad Request' },
  },
};

export const productCategorySchema: SchemaObject = {
  type: 'object',
  required: ['uuid', 'name'],
  properties: {
    uuid: {
      type: 'string',
      format: 'uuid',
      example: '11111111-1111-4111-8111-111111111101',
    },
    name: { type: 'string', example: 'Almacén' },
  },
};

export const productSchema: SchemaObject = {
  type: 'object',
  required: [
    'uuid',
    'name',
    'sku',
    'cost',
    'sale_price',
    'target_margin',
    'profit',
    'current_margin',
    'suggested_price',
    'markup',
    'price_difference',
    'category',
    'created_at',
    'updated_at',
  ],
  properties: {
    uuid: {
      type: 'string',
      format: 'uuid',
      example: '22222222-2222-4222-8222-222222222201',
    },
    name: { type: 'string', example: 'Yerba mate Playadito 1 kg' },
    sku: { type: 'string', example: 'ALM-YER-PLAY-1KG' },
    cost: moneyProperty('Costo del producto con 2 decimales.', '2850.00'),
    sale_price: moneyProperty(
      'Precio de venta actual con 2 decimales.',
      '3990.00',
    ),
    target_margin: moneyProperty(
      'Margen deseado sobre el precio de venta, mayor o igual a 0 y menor a 100.',
      '28.00',
    ),
    profit: moneyProperty(
      'Ganancia bruta: precio de venta menos costo.',
      '1140.00',
    ),
    current_margin: nullableMoneyProperty(
      'Margen actual sobre el precio de venta. Es null cuando el precio de venta es 0.',
      '28.57',
    ),
    suggested_price: nullableMoneyProperty(
      'Precio sugerido para alcanzar el margen deseado, redondeado hacia arriba. Es null cuando el margen deseado es 100%.',
      '3958.34',
    ),
    markup: nullableMoneyProperty(
      'Markup sobre el costo. Es null cuando el costo es 0.',
      '40.00',
    ),
    price_difference: nullableMoneyProperty(
      'Diferencia entre el precio sugerido y el precio de venta actual.',
      '-31.66',
    ),
    category: productCategorySchema,
    created_at: {
      type: 'string',
      format: 'date-time',
      example: '2026-01-03T00:00:00.000Z',
    },
    updated_at: {
      type: 'string',
      format: 'date-time',
      example: '2026-01-04T00:00:00.000Z',
    },
  },
};

export const paginationMetaSchema: SchemaObject = {
  type: 'object',
  required: ['page', 'limit', 'total', 'totalPages'],
  properties: {
    page: { type: 'integer', example: 1 },
    limit: { type: 'integer', example: 20 },
    total: { type: 'integer', example: 19 },
    totalPages: { type: 'integer', example: 1 },
  },
};

export const productListResponseSchema: SchemaObject = {
  type: 'object',
  required: ['data', 'meta'],
  properties: {
    data: { type: 'array', items: productSchema },
    meta: paginationMetaSchema,
  },
};

export const productItemResponseSchema: SchemaObject = {
  type: 'object',
  required: ['data'],
  properties: {
    data: productSchema,
  },
};

export const productSimulationSchema: SchemaObject = {
  type: 'object',
  required: [
    'uuid',
    'original_cost',
    'adjusted_cost',
    'current_sale_price',
    'suggested_price',
    'target_margin',
    'price_difference',
    'resulting_margin',
  ],
  properties: {
    uuid: {
      type: 'string',
      format: 'uuid',
      example: '22222222-2222-4222-8222-222222222201',
    },
    original_cost: moneyProperty('Costo persistido del producto.', '2850.00'),
    adjusted_cost: moneyProperty(
      'Costo luego de aplicar el porcentaje de aumento.',
      '3135.00',
    ),
    current_sale_price: moneyProperty(
      'Precio de venta persistido. La simulación no lo modifica.',
      '3990.00',
    ),
    suggested_price: nullableMoneyProperty(
      'Precio sugerido calculado con el costo ajustado y el margen deseado.',
      '4354.17',
    ),
    target_margin: moneyProperty(
      'Margen deseado usado en la simulación.',
      '28.00',
    ),
    price_difference: nullableMoneyProperty(
      'Diferencia entre el precio sugerido simulado y el precio de venta actual.',
      '364.17',
    ),
    resulting_margin: nullableMoneyProperty(
      'Margen resultante si se mantiene el precio de venta actual con el costo ajustado.',
      '21.43',
    ),
  },
};

export const productSimulationResponseSchema: SchemaObject = {
  type: 'object',
  required: ['data'],
  properties: {
    data: productSimulationSchema,
  },
};

export const categorySchema: SchemaObject = {
  type: 'object',
  required: ['uuid', 'name', 'created_at', 'updated_at'],
  properties: {
    uuid: {
      type: 'string',
      format: 'uuid',
      example: '11111111-1111-4111-8111-111111111101',
    },
    name: { type: 'string', example: 'Almacén' },
    created_at: {
      type: 'string',
      format: 'date-time',
      example: '2026-01-01T00:00:00.000Z',
    },
    updated_at: {
      type: 'string',
      format: 'date-time',
      example: '2026-01-02T00:00:00.000Z',
    },
  },
};

export const categoryListResponseSchema: SchemaObject = {
  type: 'object',
  required: ['data'],
  properties: {
    data: { type: 'array', items: categorySchema },
  },
};

export const healthResponseSchema: SchemaObject = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'ok' },
    info: {
      type: 'object',
      properties: {
        database: {
          type: 'object',
          properties: {
            status: { type: 'string', example: 'up' },
          },
        },
      },
    },
  },
};
