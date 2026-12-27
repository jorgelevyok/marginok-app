import { Injectable } from '@nestjs/common';
import {
  buildDashboardSummary,
  type DashboardSummaryResponse,
} from '@marginok/shared';
import { ProductsService } from '../products/products.service.js';

@Injectable()
export class DashboardService {
  constructor(private readonly productsService: ProductsService) {}

  async getSummary(): Promise<DashboardSummaryResponse> {
    const products = await this.productsService.findAllResponses();
    return { data: buildDashboardSummary(products) };
  }
}
