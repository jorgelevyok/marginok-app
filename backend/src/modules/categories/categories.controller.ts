import { Controller, Get } from '@nestjs/common';
import { CategoriesService } from './categories.service.js';
import type { CategoryListResponse } from './category.response.js';

@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  findAll(): Promise<CategoryListResponse> {
    return this.categoriesService.findAll();
  }
}
