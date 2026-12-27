import { useLocation } from "react-router-dom";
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
  const location = useLocation();

  return <SimulatorView initialProductUuid={readProductUuid(location.state)} />;
}
