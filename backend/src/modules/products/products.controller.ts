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
} from '@nestjs/common';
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
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';
import type {
  ProductItemResponse,
  ProductListResponse,
  ProductSimulationResponse,
} from './product.response.js';
import { ProductsService } from './products.service.js';

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  findAll(
    @Query(new ZodValidationPipe(productListQuerySchema)) query: ProductListQuery,
  ): Promise<ProductListResponse> {
    return this.productsService.findAll(query);
  }

  @Get(':uuid')
  findOne(
    @Param('uuid', new ZodValidationPipe(uuidSchema)) uuid: string,
  ): Promise<ProductItemResponse> {
    return this.productsService.findOne(uuid);
  }

  @Post()
  create(
    @Body(new ZodValidationPipe(createProductSchema)) dto: CreateProduct,
  ): Promise<ProductItemResponse> {
    return this.productsService.create(dto);
  }

  @Post(':uuid/simulate')
  @HttpCode(200)
  simulate(
    @Param('uuid', new ZodValidationPipe(uuidSchema)) uuid: string,
    @Body(new ZodValidationPipe(simulateProductSchema)) dto: SimulateProduct,
  ): Promise<ProductSimulationResponse> {
    return this.productsService.simulate(uuid, dto);
  }

  @Patch(':uuid')
  update(
    @Param('uuid', new ZodValidationPipe(uuidSchema)) uuid: string,
    @Body(new ZodValidationPipe(updateProductSchema)) dto: UpdateProduct,
  ): Promise<ProductItemResponse> {
    return this.productsService.update(uuid, dto);
  }

  @Delete(':uuid')
  @HttpCode(204)
  remove(
    @Param('uuid', new ZodValidationPipe(uuidSchema)) uuid: string,
  ): Promise<void> {
    return this.productsService.remove(uuid);
  }
}
