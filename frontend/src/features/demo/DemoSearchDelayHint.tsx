import { env } from "../../config/env";
import styles from "./DemoFailureControl.module.css";

export function DemoSearchDelayHint() {
  if (!env.enableDemoSearchDelays) {
    return null;
  }

  return (
    <p className={styles.control}>
      Herramienta de demostración: las búsquedas yerba, aceite y azúcar se
      demoran 2500 ms, 1500 ms y 300 ms.
    </p>
  );
}
