import { Package } from "lucide-react";
import { Card, EmptyState, PageHeader } from "../components/ui";
import styles from "./page.module.css";

export function ProductsPage() {
  return (
    <div className={styles.page}>
      <PageHeader
        title="Productos"
        description="Administrá costos, precios de venta y márgenes de ganancia."
      />
      <Card>
        <EmptyState
          icon={Package}
          title="La tabla de productos todavía no está disponible"
          description="En el próximo paso se incorporará el listado con búsqueda, filtros y paginación."
        />
      </Card>
    </div>
  );
}
