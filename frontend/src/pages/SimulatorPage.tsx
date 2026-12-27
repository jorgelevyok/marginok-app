import { useLocation } from "react-router-dom";
import { useCatalog } from "../features/catalog/useCatalog";
import { SimulatorView } from "../features/simulator/SimulatorView";

function readProductUuid(state: unknown): string | undefined {
  if (
    typeof state === "object" &&
    state !== null &&
    "productUuid" in state &&
    typeof state.productUuid === "string"
  ) {
    return state.productUuid;
  }

  return undefined;
}

export function SimulatorPage() {
  const catalog = useCatalog();
  const location = useLocation();

  return (
    <SimulatorView
      catalog={catalog}
      initialProductUuid={readProductUuid(location.state)}
      onRetry={catalog.retry}
      onApply={catalog.updateProduct}
    />
  );
}
