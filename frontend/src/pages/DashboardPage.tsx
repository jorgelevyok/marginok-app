import { DashboardView } from "../features/dashboard/DashboardView";
import { useCatalog } from "../features/catalog/useCatalog";

export function DashboardPage() {
  const catalog = useCatalog();

  return <DashboardView catalog={catalog} onRetry={catalog.retry} />;
}
