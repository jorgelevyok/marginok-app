import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { FlaskConical } from "lucide-react";
import { Button } from "../../components/ui";
import { env } from "../../config/env";
import {
  getDemoFailureSnapshot,
  isDemoFailuresUiEnabled,
  setSimulateNextUpdateFailure,
  subscribeDemoFailure,
} from "./demo-failure";
import styles from "./DemoToolsControl.module.css";

export function DemoToolsControl() {
  const failuresEnabled = isDemoFailuresUiEnabled();
  const delaysEnabled = env.enableDemoSearchDelays;
  const enabled = useSyncExternalStore(
    subscribeDemoFailure,
    getDemoFailureSnapshot,
    getDemoFailureSnapshot,
  );
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        rootRef.current?.querySelector("button")?.focus();
      }
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  if (!failuresEnabled && !delaysEnabled) {
    return null;
  }

  return (
    <div className={styles.root} ref={rootRef}>
      <Button
        variant="secondary"
        size="sm"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
      >
        <FlaskConical size={16} strokeWidth={1.75} aria-hidden="true" />
        Modo demo
      </Button>

      <div id={panelId} className={styles.panel} hidden={!open}>
          <p className={styles.title}>Herramientas de demostración</p>
          <p className={styles.help}>
            Estas opciones solo están disponibles en entornos de desarrollo y
            prueba. No modifican las reglas de negocio.
          </p>

          {failuresEnabled ? (
            <label className={styles.option}>
              <input
                type="checkbox"
                checked={enabled}
                onChange={(event) =>
                  setSimulateNextUpdateFailure(event.target.checked)
                }
              />
              <span>
                Herramienta de demostración: Simular error en la próxima
                actualización
              </span>
            </label>
          ) : null}

          {delaysEnabled ? (
            <p className={styles.help}>
              Las búsquedas yerba, aceite y azúcar se demoran 2500 ms, 1500 ms y
              300 ms para mostrar respuestas fuera de orden.
            </p>
          ) : null}

          <p className={styles.help}>
            Activá el error simulado, editá un producto y guardá para ver el
            rollback. En Productos, buscá yerba y después aceite para observar
            el descarte de respuestas antiguas.
          </p>
        </div>
    </div>
  );
}
