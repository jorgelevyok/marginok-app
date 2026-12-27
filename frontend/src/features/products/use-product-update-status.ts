import { useSyncExternalStore } from "react";
import {
  getProductUpdatePhase,
  subscribeProductUpdateStatus,
  type ProductUpdatePhase,
} from "./product-update-status";

export function useProductUpdatePhase(
  uuid: string,
): ProductUpdatePhase | undefined {
  return useSyncExternalStore(
    subscribeProductUpdateStatus,
    () => getProductUpdatePhase(uuid),
    () => getProductUpdatePhase(uuid),
  );
}
