import { Spinner } from "./Spinner";
import styles from "./BusyIndicator.module.css";

interface BusyIndicatorProps {
  label: string;
}

export function BusyIndicator({ label }: BusyIndicatorProps) {
  return (
    <p className={styles.busy} role="status" aria-live="polite">
      <Spinner size="sm" />
      <span>{label}</span>
    </p>
  );
}
