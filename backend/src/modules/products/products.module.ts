import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Category } from '../categories/category.entity.js';
import { DemoFailureInterceptor } from '../../common/demo/demo-failure.interceptor.js';
import { DemoSearchDelayInterceptor } from '../../common/demo/demo-search-delay.interceptor.js';
import { Product } from './product.entity.js';
import { ProductsController } from './products.controller.js';
import { ProductsService } from './products.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Product, Category])],
  controllers: [ProductsController],
  providers: [
    ProductsService,
    DemoFailureInterceptor,
    DemoSearchDelayInterceptor,
  ],
  exports: [ProductsService],
})
export class ProductsModule {}
