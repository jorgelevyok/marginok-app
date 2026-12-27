import { useCallback, useMemo, useState, type ReactNode } from "react";
import { ToastContext, type ToastTone } from "./toast-context";
import styles from "./ToastProvider.module.css";

type Toast = {
  id: string;
  tone: ToastTone;
  message: string;
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const notify = useCallback((tone: ToastTone, message: string) => {
    const id = crypto.randomUUID();
    setToasts((current) => [...current, { id, tone, message }]);

    window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id));
    }, 4000);
  }, []);

  const value = useMemo(() => ({ notify }), [notify]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className={styles.viewport} aria-live="polite" aria-relevant="additions">
        {toasts.map((toast) => (
          <p
            key={toast.id}
            className={toast.tone === "error" ? styles.error : styles.success}
            role={toast.tone === "error" ? "alert" : "status"}
          >
            <strong>{toast.tone === "error" ? "Error" : "Éxito"}:</strong>{" "}
            {toast.message}
          </p>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
