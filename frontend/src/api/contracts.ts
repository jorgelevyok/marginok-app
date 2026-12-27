export type ProductCategory = {
  uuid: string;
  name: string;
};

export type Product = {
  uuid: string;
  name: string;
  sku: string;
  cost: string;
  sale_price: string;
  target_margin: string;
  profit: string;
  current_margin: string | null;
  suggested_price: string | null;
  markup: string | null;
  price_difference: string | null;
  category: ProductCategory;
  created_at: string;
  updated_at: string;
};

export type PaginationMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type ProductListResponse = {
  data: Product[];
  meta: PaginationMeta;
};

export type Category = {
  uuid: string;
  name: string;
  created_at: string;
  updated_at: string;
};

export type CategoryListResponse = {
  data: Category[];
};
