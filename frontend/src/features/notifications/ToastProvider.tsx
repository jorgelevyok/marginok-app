import { useCallback, useMemo, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { IconButton } from "../../components/ui";
import { ToastContext, type ToastTone } from "./toast-context";
import styles from "./ToastProvider.module.css";

type Toast = {
  id: string;
  tone: ToastTone;
  message: string;
};

const TOAST_DURATION_MS = 8000;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const notify = useCallback(
    (tone: ToastTone, message: string) => {
      const id = crypto.randomUUID();
      setToasts((current) => [...current, { id, tone, message }]);

      window.setTimeout(() => {
        dismiss(id);
      }, TOAST_DURATION_MS);
    },
    [dismiss],
  );

  const value = useMemo(() => ({ notify }), [notify]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className={styles.viewport}>
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={toast.tone === "error" ? styles.error : styles.success}
            role={toast.tone === "error" ? "alert" : "status"}
          >
            <p className={styles.message}>
              <strong>{toast.tone === "error" ? "Error" : "Éxito"}:</strong>{" "}
              {toast.message}
            </p>
            <IconButton
              label="Cerrar notificación"
              icon={X}
              onClick={() => dismiss(toast.id)}
            />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
