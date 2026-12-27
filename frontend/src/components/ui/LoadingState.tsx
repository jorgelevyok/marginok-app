import type { ReactNode } from "react";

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
      {children}
    </div>
  );
}
