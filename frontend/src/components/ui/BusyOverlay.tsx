import { Spinner } from "./Spinner";
import styles from "./BusyIndicator.module.css";

interface BusyOverlayProps {
  label: string;
}

export function BusyOverlay({ label }: BusyOverlayProps) {
  return (
    <div className={styles.overlay} role="status" aria-live="polite" aria-label={label}>
      <div className={styles.overlayCard}>
        <Spinner size="md" />
        <span>{label}</span>
      </div>
    </div>
  );
}
