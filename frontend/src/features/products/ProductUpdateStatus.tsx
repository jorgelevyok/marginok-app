import { PRODUCT_UPDATE_PHASE_LABELS } from "./product-update-status";
import { useProductUpdatePhase } from "./use-product-update-status";
import styles from "./ProductUpdateStatus.module.css";

interface ProductUpdateStatusProps {
  uuid: string;
}

export function ProductUpdateStatus({ uuid }: ProductUpdateStatusProps) {
  const phase = useProductUpdatePhase(uuid);

  if (!phase) {
    return null;
  }

  return (
    <span className={styles.status} data-phase={phase}>
      {PRODUCT_UPDATE_PHASE_LABELS[phase]}
    </span>
  );
}
