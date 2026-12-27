import { Calculator } from "lucide-react";
import { Card, EmptyState, PageHeader } from "../components/ui";
import styles from "./page.module.css";

export function SimulatorPage() {
  return (
    <div className={styles.page}>
      <PageHeader
        title="Simulador"
        description="Estimá el impacto de un aumento de costos sobre el precio y el margen."
      />
      <Card>
        <EmptyState
          icon={Calculator}
          title="El simulador todavía no está disponible"
          description="En el próximo paso se incorporará la simulación de aumentos por inflación."
        />
      </Card>
    </div>
  );
}
