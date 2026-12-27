import { useSyncExternalStore } from "react";
import {
  getDemoFailureSnapshot,
  isDemoFailuresUiEnabled,
  setSimulateNextUpdateFailure,
  subscribeDemoFailure,
} from "./demo-failure";
import styles from "./DemoFailureControl.module.css";

export function DemoFailureControl() {
  const enabled = useSyncExternalStore(
    subscribeDemoFailure,
    getDemoFailureSnapshot,
    getDemoFailureSnapshot,
  );

  if (!isDemoFailuresUiEnabled()) {
    return null;
  }

  return (
    <label className={styles.control}>
      <input
        type="checkbox"
        checked={enabled}
        onChange={(event) => setSimulateNextUpdateFailure(event.target.checked)}
      />
      <span>
        Herramienta de demostración: Simular error en la próxima actualización
      </span>
    </label>
  );
}
