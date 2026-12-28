import type { ReactNode } from "react";
import { Spinner } from "./Spinner";
import styles from "./BusyIndicator.module.css";

interface LoadingStateProps {
  label?: string;
  children: ReactNode;
}

export function LoadingState({
  label = "Cargando",
  children,
}: LoadingStateProps) {
  return (
    <div role="status" aria-busy="true" aria-label={label}>
      <p className={styles.busy}>
        <Spinner size="md" />
        <span>{label}</span>
      </p>
      {children}
    </div>
  );
}
