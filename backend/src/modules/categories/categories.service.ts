import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  toCategoryResponse,
  type CategoryListResponse,
} from './category.response.js';
import { Category } from './category.entity.js';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly categories: Repository<Category>,
  ) {}

  async findAll(): Promise<CategoryListResponse> {
    const categories = await this.categories.find({
      order: { name: 'ASC', uuid: 'ASC' },
    });

    return {
      data: categories.map(toCategoryResponse),
    };
  }
}
