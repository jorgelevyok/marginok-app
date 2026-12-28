import { CircleAlert } from "lucide-react";
import type { ReactNode } from "react";
import styles from "./State.module.css";

interface ErrorStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function ErrorState({ title, description, action }: ErrorStateProps) {
  return (
    <div className={styles.state} role="alert">
      <CircleAlert
        className={styles.errorIcon}
        size={24}
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <h2 className={styles.title}>{title}</h2>
      <p className={styles.description}>{description}</p>
      {action ? <div className={styles.action}>{action}</div> : null}
    </div>
  );
}
