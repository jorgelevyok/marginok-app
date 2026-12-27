import type { Category } from './category.entity.js';

export type CategoryResponse = {
  uuid: string;
  name: string;
  created_at: string;
  updated_at: string;
};

export type CategoryListResponse = {
  data: CategoryResponse[];
};

export function toCategoryResponse(category: Category): CategoryResponse {
  return {
    uuid: category.uuid,
    name: category.name,
    created_at: category.createdAt.toISOString(),
    updated_at: category.updatedAt.toISOString(),
  };
}
