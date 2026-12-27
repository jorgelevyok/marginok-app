import type { Category, Product } from "../../api/contracts";

export type CatalogState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | {
      status: "success";
      products: readonly Product[];
      categories: readonly Category[];
    };
