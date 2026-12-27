export type ProductUpdatePhase =
  | "pending"
  | "confirmed"
  | "failed"
  | "restored";

const phases = new Map<string, ProductUpdatePhase>();
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function subscribeProductUpdateStatus(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getProductUpdatePhase(
  uuid: string,
): ProductUpdatePhase | undefined {
  return phases.get(uuid);
}

export function setProductUpdatePhase(
  uuid: string,
  phase: ProductUpdatePhase | undefined,
): void {
  if (phase === undefined) {
    phases.delete(uuid);
  } else {
    phases.set(uuid, phase);
  }

  emit();
}

export function resetProductUpdateStatus(): void {
  phases.clear();
  emit();
}

export const PRODUCT_UPDATE_PHASE_LABELS: Record<ProductUpdatePhase, string> = {
  pending: "Guardado pendiente",
  confirmed: "Actualización confirmada",
  failed: "Actualización fallida",
  restored: "Valores restaurados",
};

export function productUpdateLiveMessage(
  phase: ProductUpdatePhase | undefined,
  productName: string,
): string | null {
  if (!phase) {
    return null;
  }

  return `${productName}: ${PRODUCT_UPDATE_PHASE_LABELS[phase]}`;
}
