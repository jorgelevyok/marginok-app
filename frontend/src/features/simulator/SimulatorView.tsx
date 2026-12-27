import { useMemo, useState } from "react";
import { Calculator } from "lucide-react";
import type { UpdateProduct } from "@marginok/shared";
import type { Product } from "../../api/contracts";
import type { CatalogState } from "../catalog/useCatalog";
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  PageHeader,
  Skeleton,
} from "../../components/ui";
import { formatMoney, formatPercent } from "../../lib/format";
import { CatalogMemoryError } from "../catalog/catalog-memory";
import { useToast } from "../notifications/toast-context";
import { ApplySimulationDialog, type ApplyMode } from "./ApplySimulationDialog";
import { FinancialComparison } from "./FinancialComparison";
import { ProductSelector } from "./ProductSelector";
import { SimulationForm } from "./SimulationForm";
import { SimulationResults } from "./SimulationResults";
import {
  buildSimulationView,
  parseSimulationValues,
  type SimulationFormValues,
} from "./simulation";
import styles from "./Simulator.module.css";

interface SimulatorViewProps {
  catalog: CatalogState;
  initialProductUuid?: string;
  onRetry: () => void;
  onApply: (uuid: string, input: UpdateProduct) => Promise<Product>;
}

function valuesForProduct(product: Product | undefined): SimulationFormValues {
  return {
    inflation_percentage: "",
    target_margin: product?.target_margin ?? "",
  };
}

export function SimulatorView({
  catalog,
  initialProductUuid,
  onRetry,
  onApply,
}: SimulatorViewProps) {
  const { notify } = useToast();
  const [search, setSearch] = useState("");
  const [selectedUuid, setSelectedUuid] = useState(initialProductUuid ?? "");
  const [formValues, setFormValues] = useState<SimulationFormValues>(() => {
    if (catalog.status !== "success") {
      return valuesForProduct(undefined);
    }

    return valuesForProduct(
      catalog.products.find((product) => product.uuid === initialProductUuid),
    );
  });
  const [applyOpen, setApplyOpen] = useState(false);
  const [applying, setApplying] = useState(false);

  const selectedProduct =
    catalog.status === "success"
      ? catalog.products.find((product) => product.uuid === selectedUuid)
      : undefined;

  const parsed = parseSimulationValues(formValues);
  const simulation = useMemo(() => {
    if (!selectedProduct || !parsed.success) {
      return null;
    }

    return buildSimulationView(selectedProduct, parsed.data);
  }, [parsed, selectedProduct]);

  const selectProduct = (uuid: string) => {
    setSelectedUuid(uuid);
    if (catalog.status !== "success") {
      return;
    }

    const product = catalog.products.find((item) => item.uuid === uuid);
    setFormValues(valuesForProduct(product));
  };

  const resetParameters = () => {
    setFormValues(valuesForProduct(selectedProduct));
  };

  const handleApply = async (mode: ApplyMode, saveMargin: boolean) => {
    if (!selectedProduct || !simulation || applying) {
      return;
    }

    const patch: UpdateProduct = {
      cost: simulation.adjustedCost,
    };

    if (mode === "cost-and-price" && simulation.suggestedPrice) {
      patch.sale_price = simulation.suggestedPrice;
    }

    if (saveMargin && simulation.targetMargin !== selectedProduct.target_margin) {
      patch.target_margin = simulation.targetMargin;
    }

    setApplying(true);

    try {
      const updated = await onApply(selectedProduct.uuid, patch);
      setFormValues(valuesForProduct(updated));
      setApplyOpen(false);
      notify("success", "Valores simulados aplicados en esta sesión.");
    } catch (error) {
      const message =
        error instanceof CatalogMemoryError || error instanceof Error
          ? error.message
          : "No se pudieron aplicar los cambios.";
      notify("error", `Error al aplicar los cambios. ${message}`);
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className={styles.page}>
      <PageHeader
        title="Simulador de inflación"
        description="Estimá el impacto de un aumento de costo sobre el precio y el margen del producto."
      />
      <p className={styles.note}>
        Esta pantalla simula un aumento estimado del costo del producto. No es
        una predicción oficial de inflación y no consulta fuentes externas.
      </p>
      <p className={styles.note}>
        Los cambios aplicados se conservan solo durante esta sesión y todavía no
        se envían al servidor.
      </p>

      {catalog.status === "loading" ? (
        <div
          className={styles.skeleton}
          aria-busy="true"
          aria-live="polite"
          aria-label="Cargando simulador"
        >
          <Skeleton height="36px" />
          <Skeleton height="220px" />
        </div>
      ) : null}

      {catalog.status === "error" ? (
        <ErrorState
          title="No se pudo cargar el simulador"
          description={catalog.message}
          action={<Button onClick={onRetry}>Reintentar</Button>}
        />
      ) : null}

      {catalog.status === "success" && catalog.products.length === 0 ? (
        <EmptyState
          icon={Calculator}
          title="No hay productos para simular"
          description="Cuando existan productos, vas a poder estimar el impacto de un aumento de costo."
        />
      ) : null}

      {catalog.status === "success" && catalog.products.length > 0 ? (
        <>
          <Card title="Producto">
            <ProductSelector
              products={catalog.products}
              search={search}
              selectedUuid={selectedUuid}
              onSearchChange={setSearch}
              onSelect={selectProduct}
            />
          </Card>

          {!selectedProduct ? (
            <EmptyState
              icon={Calculator}
              title="Ningún producto seleccionado"
              description="Elegí un producto para ver su situación actual y simular un aumento de costo."
            />
          ) : (
            <>
              <Card title="Situación actual">
                <dl className={styles.currentGrid}>
                  <div>
                    <dt>Producto</dt>
                    <dd>{selectedProduct.name}</dd>
                  </div>
                  <div>
                    <dt>SKU</dt>
                    <dd>{selectedProduct.sku}</dd>
                  </div>
                  <div>
                    <dt>Categoría</dt>
                    <dd>{selectedProduct.category.name}</dd>
                  </div>
                  <div>
                    <dt>Costo unitario</dt>
                    <dd>{formatMoney(selectedProduct.cost)}</dd>
                  </div>
                  <div>
                    <dt>Precio de venta</dt>
                    <dd>{formatMoney(selectedProduct.sale_price)}</dd>
                  </div>
                  <div>
                    <dt>Margen deseado</dt>
                    <dd>{formatPercent(selectedProduct.target_margin)}</dd>
                  </div>
                  <div>
                    <dt>Ganancia bruta</dt>
                    <dd>{formatMoney(selectedProduct.profit)}</dd>
                  </div>
                  <div>
                    <dt>Margen actual</dt>
                    <dd>{formatPercent(selectedProduct.current_margin)}</dd>
                  </div>
                </dl>
              </Card>

              <Card title="Parámetros de la simulación">
                <SimulationForm
                  values={formValues}
                  onChange={setFormValues}
                  onReset={resetParameters}
                />
              </Card>

              <Card title="Resultados">
                <SimulationResults
                  simulation={simulation}
                  invalid={!parsed.success && formValues.inflation_percentage !== ""}
                />
              </Card>

              {simulation ? (
                <Card title="Comparación financiera">
                  <FinancialComparison simulation={simulation} />
                </Card>
              ) : null}

              <div className={styles.actions}>
                <Button
                  onClick={() => setApplyOpen(true)}
                  disabled={!simulation || applying}
                >
                  Aplicar nuevos valores
                </Button>
              </div>
            </>
          )}
        </>
      ) : null}

      {selectedProduct && simulation ? (
        <ApplySimulationDialog
          key={`${selectedProduct.uuid}-${applyOpen}`}
          open={applyOpen}
          product={selectedProduct}
          simulation={simulation}
          applying={applying}
          onCancel={() => {
            if (!applying) {
              setApplyOpen(false);
            }
          }}
          onConfirm={(mode, saveMargin) => {
            void handleApply(mode, saveMargin);
          }}
        />
      ) : null}
    </div>
  );
}
