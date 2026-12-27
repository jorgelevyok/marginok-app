import { Link } from "react-router-dom";
import { ErrorState, PageHeader } from "../components/ui";
import styles from "./page.module.css";
import buttonStyles from "../components/ui/Button.module.css";
import { cn } from "../lib/cn";

export function NotFoundPage() {
  return (
    <div className={styles.page}>
      <PageHeader
        title="Página no encontrada"
        description="La ruta solicitada no forma parte de MargenOK."
      />
      <ErrorState
        title="No encontramos esa pantalla"
        description="Volvé al resumen para continuar trabajando."
        action={
          <Link
            to="/dashboard"
            className={cn(
              buttonStyles.button,
              buttonStyles.primary,
              buttonStyles.md,
              styles.actionLink,
            )}
          >
            Ir al resumen
          </Link>
        }
      />
    </div>
  );
}
