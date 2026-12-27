import { ProductsView } from "../features/products/ProductsView";
import { useCatalog } from "../features/catalog/useCatalog";

export function ProductsPage() {
  const catalog = useCatalog();

  return <ProductsView catalog={catalog} onRetry={catalog.retry} />;
}
