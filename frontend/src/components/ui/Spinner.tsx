import { cn } from "../../lib/cn";
import styles from "./Spinner.module.css";

interface SpinnerProps {
  size?: "sm" | "md";
  label?: string;
}

export function Spinner({ size = "md", label = "Cargando" }: SpinnerProps) {
  return (
    <span className={cn(styles.spinner, styles[size])} aria-hidden="true">
      <span className="visually-hidden">{label}</span>
    </span>
  );
}
