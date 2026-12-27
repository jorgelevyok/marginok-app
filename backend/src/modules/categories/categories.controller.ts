import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { categoryListResponseSchema } from '../../swagger/openapi-schemas.js';
import { CategoriesService } from './categories.service.js';
import type { CategoryListResponse } from './category.response.js';

@ApiTags('Categories')
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  @ApiOperation({
    summary: 'Listar categorías',
    description:
      'Devuelve las categorías ordenadas por nombre. Cada categoría expone su UUID público y omite el identificador numérico interno.',
  })
  @ApiOkResponse({
    description: 'Listado de categorías.',
    schema: categoryListResponseSchema,
    example: {
      data: [
        {
          uuid: '11111111-1111-4111-8111-111111111101',
          name: 'Almacén',
          created_at: '2026-01-01T00:00:00.000Z',
          updated_at: '2026-01-02T00:00:00.000Z',
        },
      ],
    },
  })
  findAll(): Promise<CategoryListResponse> {
    return this.categoriesService.findAll();
  }
}
