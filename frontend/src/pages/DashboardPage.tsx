import { LayoutDashboard } from "lucide-react";
import { Card, EmptyState, PageHeader } from "../components/ui";
import styles from "./page.module.css";

export function DashboardPage() {
  return (
    <div className={styles.page}>
      <PageHeader
        title="Resumen"
        description="Vista general de productos, márgenes y precios del comercio."
      />
      <div className={styles.grid}>
        <Card title="Productos">
          <EmptyState
            icon={LayoutDashboard}
            title="Sin indicadores todavía"
            description="El resumen de productos se mostrará en esta sección."
          />
        </Card>
        <Card title="Márgenes">
          <EmptyState
            icon={LayoutDashboard}
            title="Sin indicadores todavía"
            description="Los márgenes promedio se mostrarán en esta sección."
          />
        </Card>
        <Card title="Precios">
          <EmptyState
            icon={LayoutDashboard}
            title="Sin indicadores todavía"
            description="Las diferencias de precio se mostrarán en esta sección."
          />
        </Card>
      </div>
    </div>
  );
}
