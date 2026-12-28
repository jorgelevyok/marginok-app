import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Calculator } from "lucide-react";
import type { SimulateProduct, UpdateProduct } from "@marginok/shared";
import type { Product, ProductSimulation } from "../../api/contracts";
import { getErrorMessage, isAbortError } from "../../api/http-error";
import {
  BusyIndicator,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  Skeleton,
} from "../../components/ui";
import { formatMoney, formatPercent } from "../../lib/format";
import { isProductUpdatePending } from "../products/product-update-lock";
import { productUpdateLiveMessage } from "../products/product-update-status";
import { useProductUpdatePhase } from "../products/use-product-update-status";
import { useToast } from "../notifications/toast-context";
import {
  useAllProductsQuery,
  useSimulateProduct,
  useUpdateProduct,
} from "../products/use-products";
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
  initialProductUuid?: string;
}

type ConfirmedSimulation = {
  productUuid: string;
  inflationPercentage: string;
  targetMargin: string;
  result: ProductSimulation;
};

function valuesForProduct(product: Product | undefined): SimulationFormValues {
  return {
    inflation_percentage: "",
    target_margin: product?.target_margin ?? "",
  };
}

function sameSimulationInput(
  confirmed: ConfirmedSimulation,
  productUuid: string,
  input: SimulateProduct,
): boolean {
  return (
    confirmed.productUuid === productUuid &&
    confirmed.inflationPercentage === input.inflation_percentage &&
    confirmed.targetMargin === (input.target_margin ?? confirmed.targetMargin)
  );
}

export function SimulatorView({ initialProductUuid }: SimulatorViewProps) {
  const { notify } = useToast();
  const productsQuery = useAllProductsQuery();
  const simulateMutation = useSimulateProduct();
  const updateMutation = useUpdateProduct();
  const [search, setSearch] = useState("");
  const [selectedUuid, setSelectedUuid] = useState(initialProductUuid ?? "");
  const [formValues, setFormValues] = useState<SimulationFormValues>({
    inflation_percentage: "",
    target_margin: "",
  });
  const [hydratedUuid, setHydratedUuid] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<ConfirmedSimulation | null>(null);
  const [simulationError, setSimulationError] = useState<string | null>(null);
  const [simulationAttempted, setSimulationAttempted] = useState(false);
  const [applyOpen, setApplyOpen] = useState(false);

  const products = productsQuery.data ?? [];
  const selectedProduct = products.find((product) => product.uuid === selectedUuid);

  if (selectedProduct && hydratedUuid !== selectedProduct.uuid) {
    setHydratedUuid(selectedProduct.uuid);
    setFormValues(valuesForProduct(selectedProduct));
    setConfirmed(null);
    setSimulationError(null);
    setSimulationAttempted(false);
  }

  const parsed = parseSimulationValues(formValues);
  const preview = useMemo(() => {
    if (!selectedProduct || !parsed.success) {
      return null;
    }

    return buildSimulationView(selectedProduct, parsed.data);
  }, [parsed, selectedProduct]);

  const confirmedMatches =
    selectedProduct !== undefined &&
    parsed.success &&
    confirmed !== null &&
    sameSimulationInput(confirmed, selectedProduct.uuid, parsed.data);

  const confirmedView = useMemo(() => {
    if (!selectedProduct || !confirmedMatches || !confirmed) {
      return null;
    }

    return buildSimulationView(selectedProduct, {
      inflation_percentage: confirmed.inflationPercentage,
      target_margin: confirmed.targetMargin,
    });
  }, [confirmed, confirmedMatches, selectedProduct]);

  const selectProduct = (uuid: string) => {
    setSelectedUuid(uuid);
    const product = products.find((item) => item.uuid === uuid);
    setFormValues(valuesForProduct(product));
    setHydratedUuid(uuid);
    setConfirmed(null);
    setSimulationError(null);
    setSimulationAttempted(false);
  };

  const resetParameters = () => {
    setFormValues(valuesForProduct(selectedProduct));
    setConfirmed(null);
    setSimulationError(null);
    setSimulationAttempted(false);
  };

  const handleConfirmSimulation = async () => {
    if (!selectedProduct || simulateMutation.isPending) {
      return;
    }

    if (!parsed.success) {
      setSimulationAttempted(true);
      const firstIssue = parsed.error.issues[0]?.path[0];
      const fieldId =
        firstIssue === "target_margin"
          ? "simulation-target-margin"
          : "simulation-inflation";
      document.getElementById(fieldId)?.focus();
      return;
    }

    setSimulationError(null);

    try {
      const result = await simulateMutation.mutateAsync({
        uuid: selectedProduct.uuid,
        input: parsed.data,
      });
      setConfirmed({
        productUuid: selectedProduct.uuid,
        inflationPercentage: parsed.data.inflation_percentage,
        targetMargin: parsed.data.target_margin ?? selectedProduct.target_margin,
        result,
      });
    } catch (error) {
      setConfirmed(null);
      setSimulationError(
        getErrorMessage(error, "No se pudo confirmar la simulación."),
      );
    }
  };

  const handleApply = async (mode: ApplyMode, saveMargin: boolean) => {
    if (
      !selectedProduct ||
      !confirmed ||
      !confirmedMatches ||
      isProductUpdatePending(selectedProduct.uuid)
    ) {
      return;
    }

    const patch: UpdateProduct = {
      cost: confirmed.result.adjusted_cost,
    };

    if (mode === "cost-and-price" && confirmed.result.suggested_price) {
      patch.sale_price = confirmed.result.suggested_price;
    }

    if (saveMargin && confirmed.result.target_margin !== selectedProduct.target_margin) {
      patch.target_margin = confirmed.result.target_margin;
    }

    const uuid = selectedProduct.uuid;
    setApplyOpen(false);

    try {
      const updated = await updateMutation.mutateAsync({
        uuid,
        input: patch,
      });
      setFormValues(valuesForProduct(updated));
      setConfirmed(null);
      notify("success", "Valores simulados aplicados correctamente.");
    } catch (error) {
      const detail = getErrorMessage(
        error,
        "No se pudieron aplicar los cambios.",
      );
      setApplyOpen(true);
      notify(
        "error",
        `No se pudo actualizar el producto. Se restauraron los valores anteriores. ${detail}`,
      );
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
        una predicción oficial de inflación. Los cambios solamente se guardan
        cuando confirmás y aplicás los nuevos valores.
      </p>

      {productsQuery.isPending ||
      (productsQuery.isError && isAbortError(productsQuery.error)) ? (
        <LoadingState label="Cargando simulador">
          <div className={styles.skeleton}>
            <Skeleton height="36px" />
            <Skeleton height="220px" />
          </div>
        </LoadingState>
      ) : null}

      {productsQuery.isError && !isAbortError(productsQuery.error) ? (
        <ErrorState
          title="No se pudo cargar el simulador"
          description={getErrorMessage(
            productsQuery.error,
            "No se pudo cargar el simulador.",
          )}
          action={
            <Button
              onClick={() => {
                void productsQuery.refetch();
              }}
            >
              Reintentar
            </Button>
          }
        />
      ) : null}

      {productsQuery.isSuccess && products.length === 0 ? (
        <EmptyState
          icon={Calculator}
          title="No hay productos para simular"
          description="Cuando existan productos, vas a poder estimar el impacto de un aumento de costo."
          action={
            <Link to="/products" className={styles.productsLink}>
              Ir a productos
            </Link>
          }
        />
      ) : null}

      {productsQuery.isSuccess && products.length > 0 ? (
        <>
          {productsQuery.isFetching ? (
            <BusyIndicator label="Actualizando productos..." />
          ) : null}
          {!selectedProduct ? (
            <>
              <Card title="Producto" className={styles.selectorCard}>
                <ProductSelector
                  products={products}
                  search={search}
                  selectedUuid={selectedUuid}
                  onSearchChange={setSearch}
                  onSelect={selectProduct}
                />
              </Card>
              <EmptyState
                icon={Calculator}
                title="Ningún producto seleccionado"
                description="Elegí un producto para ver su situación actual y simular un aumento de costo."
                action={
                  <Button
                    variant="secondary"
                    onClick={() => {
                      document.getElementById("simulator-product")?.focus();
                    }}
                  >
                    Seleccionar producto
                  </Button>
                }
              />
            </>
          ) : (
            <div className={styles.workspace}>
              <div className={styles.column}>
                <Card title="Producto">
                  <ProductSelector
                    products={products}
                    search={search}
                    selectedUuid={selectedUuid}
                    onSearchChange={setSearch}
                    onSelect={selectProduct}
                  />
                </Card>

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
                  <SimulatorUpdateStatus product={selectedProduct} />
                </Card>

                <Card title="Parámetros de la simulación">
                  <SimulationForm
                    values={formValues}
                    showErrors={simulationAttempted}
                    onChange={(values) => {
                      setFormValues(values);
                      setSimulationError(null);
                    }}
                  />
                  <div className={styles.actions}>
                    <Button
                      variant="secondary"
                      onClick={resetParameters}
                    >
                      Restablecer parámetros
                    </Button>
                    <Button
                      onClick={() => {
                        void handleConfirmSimulation();
                      }}
                      disabled={simulateMutation.isPending}
                      loading={simulateMutation.isPending}
                    >
                      Confirmar simulación
                    </Button>
                  </div>
                  {simulationError ? (
                    <p className={styles.note} role="alert">
                      {simulationError}
                    </p>
                  ) : null}
                  {confirmed && !confirmedMatches ? (
                    <p className={styles.note} role="status">
                      Los parámetros cambiaron. Confirmá de nuevo la simulación
                      antes de aplicar los valores.
                    </p>
                  ) : null}
                </Card>
              </div>

              <div className={styles.column}>
                <Card title="Resultados">
                  <SimulationResults
                    simulation={confirmedView ?? preview}
                    invalid={!parsed.success && formValues.inflation_percentage !== ""}
                  />
                </Card>

                {preview ? (
                  <Card title="Comparación financiera">
                    <FinancialComparison simulation={confirmedView ?? preview} />
                  </Card>
                ) : null}

                <div className={styles.actions}>
                  <Button
                    onClick={() => setApplyOpen(true)}
                    disabled={
                      !confirmedMatches ||
                      isProductUpdatePending(selectedProduct.uuid)
                    }
                    loading={isProductUpdatePending(selectedProduct.uuid)}
                  >
                    Aplicar nuevos valores
                  </Button>
                </div>
              </div>
            </div>
          )}
        </>
      ) : null}

      {selectedProduct && confirmedView ? (
        <ApplySimulationDialog
          key={`${selectedProduct.uuid}-${applyOpen}`}
          open={applyOpen}
          product={selectedProduct}
          simulation={confirmedView}
          applying={isProductUpdatePending(selectedProduct.uuid)}
          onCancel={() => {
            if (!isProductUpdatePending(selectedProduct.uuid)) {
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

function SimulatorUpdateStatus({ product }: { product: Product }) {
  const phase = useProductUpdatePhase(product.uuid);
  const message = productUpdateLiveMessage(phase, product.name);

  if (!message) {
    return null;
  }

  return (
    <p className={styles.note} aria-live="polite">
      {message}
    </p>
  );
}
