import { createContext, useContext } from "react";

export type ToastTone = "success" | "error";

export type ToastContextValue = {
  notify: (tone: ToastTone, message: string) => void;
};

export const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error("useToast debe usarse dentro de ToastProvider");
  }

  return context;
}
