import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import {
  createProductSchema,
  productListQuerySchema,
  simulateProductSchema,
  updateProductSchema,
  uuidSchema,
  type CreateProduct,
  type ProductListQuery,
  type SimulateProduct,
  type UpdateProduct,
} from '@marginok/shared';
import { DemoFailureInterceptor } from '../../common/demo/demo-failure.interceptor.js';
import { DemoSearchDelayInterceptor } from '../../common/demo/demo-search-delay.interceptor.js';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';
import {
  ApiCategoryNotFoundResponse,
  ApiProductNotFoundResponse,
  ApiSkuConflictResponse,
  ApiValidationErrorResponse,
} from '../../swagger/api-errors.js';
import {
  productItemResponseSchema,
  productListResponseSchema,
  productSimulationResponseSchema,
} from '../../swagger/openapi-schemas.js';
import type {
  ProductItemResponse,
  ProductListResponse,
  ProductSimulationResponse,
} from './product.response.js';
import { ProductsService } from './products.service.js';

const productExample = {
  uuid: '22222222-2222-4222-8222-222222222201',
  name: 'Yerba mate Playadito 1 kg',
  sku: 'ALM-YER-PLAY-1KG',
  cost: '2850.00',
  sale_price: '3990.00',
  target_margin: '28.00',
  profit: '1140.00',
  current_margin: '28.57',
  suggested_price: '3958.34',
  markup: '40.00',
  price_difference: '-31.66',
  category: {
    uuid: '11111111-1111-4111-8111-111111111101',
    name: 'Almacén',
  },
  created_at: '2026-01-03T00:00:00.000Z',
  updated_at: '2026-01-04T00:00:00.000Z',
};

@ApiTags('Products')
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  @UseInterceptors(DemoSearchDelayInterceptor)
  @ApiOperation({
    summary: 'Listar productos',
    description:
      'Devuelve productos paginados con indicadores financieros calculados. Permite buscar por nombre o SKU, filtrar por categoría y estado del margen, y ordenar de forma ascendente o descendente. En desarrollo y testing, si ENABLE_DEMO_SEARCH_DELAYS=true, las búsquedas yerba, aceite y azúcar se demoran 2500 ms, 1500 ms y 300 ms.',
  })
  @ApiOkResponse({
    description: 'Listado paginado de productos.',
    schema: productListResponseSchema,
    example: {
      data: [productExample],
      meta: { page: 1, limit: 20, total: 19, totalPages: 1 },
    },
  })
  @ApiValidationErrorResponse()
  findAll(
    @Query({
      schema: productListQuerySchema,
      pipes: [new ZodValidationPipe(productListQuerySchema)],
    })
    query: ProductListQuery,
  ): Promise<ProductListResponse> {
    return this.productsService.findAll(query);
  }

  @Get(':uuid')
  @ApiOperation({
    summary: 'Obtener un producto',
    description:
      'Busca un producto por su UUID público e incluye los indicadores financieros calculados.',
  })
  @ApiOkResponse({
    description: 'Producto encontrado.',
    schema: productItemResponseSchema,
    example: { data: productExample },
  })
  @ApiValidationErrorResponse()
  @ApiProductNotFoundResponse()
  findOne(
    @Param('uuid', {
      schema: uuidSchema,
      pipes: [new ZodValidationPipe(uuidSchema)],
    })
    uuid: string,
  ): Promise<ProductItemResponse> {
    return this.productsService.findOne(uuid);
  }

  @Post()
  @ApiOperation({
    summary: 'Crear un producto',
    description:
      'Crea un producto asociado a una categoría existente. El SKU debe ser único. Los importes aceptan número o texto y se normalizan a 2 decimales.',
  })
  @ApiCreatedResponse({
    description: 'Producto creado.',
    schema: productItemResponseSchema,
    example: { data: productExample },
  })
  @ApiValidationErrorResponse()
  @ApiCategoryNotFoundResponse()
  @ApiSkuConflictResponse()
  create(
    @Body({
      schema: createProductSchema,
      pipes: [new ZodValidationPipe(createProductSchema)],
    })
    dto: CreateProduct,
  ): Promise<ProductItemResponse> {
    return this.productsService.create(dto);
  }

  @Post(':uuid/simulate')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Simular un aumento de costos',
    description:
      'Calcula el costo ajustado, el precio sugerido y el margen resultante ante un aumento porcentual. No modifica el producto persistido. Si no se envía target_margin, se usa el margen deseado del producto.',
  })
  @ApiOkResponse({
    description: 'Resultado de la simulación.',
    schema: productSimulationResponseSchema,
    example: {
      data: {
        uuid: '22222222-2222-4222-8222-222222222201',
        original_cost: '2850.00',
        adjusted_cost: '3135.00',
        current_sale_price: '3990.00',
        suggested_price: '4354.17',
        target_margin: '28.00',
        price_difference: '364.17',
        resulting_margin: '21.43',
      },
    },
  })
  @ApiValidationErrorResponse()
  @ApiProductNotFoundResponse()
  simulate(
    @Param('uuid', {
      schema: uuidSchema,
      pipes: [new ZodValidationPipe(uuidSchema)],
    })
    uuid: string,
    @Body({
      schema: simulateProductSchema,
      pipes: [new ZodValidationPipe(simulateProductSchema)],
    })
    dto: SimulateProduct,
  ): Promise<ProductSimulationResponse> {
    return this.productsService.simulate(uuid, dto);
  }

  @Patch(':uuid')
  @UseInterceptors(DemoFailureInterceptor)
  @ApiOperation({
    summary: 'Actualizar un producto',
    description:
      'Actualiza uno o más campos. Recalcula los indicadores financieros con los valores persistidos. El SKU, si se envía, debe seguir siendo único. En desarrollo y testing, si ENABLE_DEMO_FAILURES=true y se envía X-Demo-Failure, la operación espera 1500 ms y responde 500 sin persistir cambios.',
  })
  @ApiOkResponse({
    description: 'Producto actualizado.',
    schema: productItemResponseSchema,
    example: {
      data: {
        ...productExample,
        sale_price: '4100.00',
        profit: '1250.00',
        current_margin: '30.49',
        markup: '43.86',
        price_difference: '-141.66',
      },
    },
  })
  @ApiValidationErrorResponse()
  @ApiProductNotFoundResponse()
  @ApiCategoryNotFoundResponse()
  @ApiSkuConflictResponse()
  update(
    @Param('uuid', {
      schema: uuidSchema,
      pipes: [new ZodValidationPipe(uuidSchema)],
    })
    uuid: string,
    @Body({
      schema: updateProductSchema,
      pipes: [new ZodValidationPipe(updateProductSchema)],
    })
    dto: UpdateProduct,
  ): Promise<ProductItemResponse> {
    return this.productsService.update(uuid, dto);
  }

  @Delete(':uuid')
  @HttpCode(204)
  @ApiOperation({
    summary: 'Eliminar un producto',
    description:
      'Elimina el producto de forma permanente. Si el UUID no existe, responde 404.',
  })
  @ApiNoContentResponse({
    description: 'Producto eliminado. La respuesta no incluye cuerpo.',
  })
  @ApiValidationErrorResponse()
  @ApiProductNotFoundResponse()
  remove(
    @Param('uuid', {
      schema: uuidSchema,
      pipes: [new ZodValidationPipe(uuidSchema)],
    })
    uuid: string,
  ): Promise<void> {
    return this.productsService.remove(uuid);
  }
}
