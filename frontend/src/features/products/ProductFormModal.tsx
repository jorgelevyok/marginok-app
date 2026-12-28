import { useState } from "react";
import type { CreateProduct, UpdateProduct } from "@marginok/shared";
import type { Category, Product } from "../../api/contracts";
import {
  BusyOverlay,
  Button,
  ConfirmDialog,
  LoadingState,
  Modal,
  Skeleton,
} from "../../components/ui";
import { ProductForm } from "./ProductForm";
import type { ProductFormValues } from "./product-form-values";
import styles from "./ProductForm.module.css";

const FORM_ID = "product-form";

interface ProductFormModalProps {
  mode: "create" | "edit";
  open: boolean;
  categories: readonly Category[];
  product?: Product;
  initialValues?: ProductFormValues;
  formKey?: string;
  submitting: boolean;
  serverError?: string | null;
  onClose: () => void;
  onCreate: (input: CreateProduct) => Promise<void>;
  onUpdate: (input: UpdateProduct) => Promise<void>;
}

export function ProductFormModal({
  mode,
  open,
  categories,
  product,
  initialValues,
  formKey,
  submitting,
  serverError = null,
  onClose,
  onCreate,
  onUpdate,
}: ProductFormModalProps) {
  const [dirty, setDirty] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);

  if (open !== wasOpen) {
    setWasOpen(open);
    if (!open) {
      setDirty(false);
      setConfirmDiscard(false);
    }
  }

  const loadingProduct = mode === "edit" && product === undefined;
  const requestClose = () => {
    if (submitting) {
      return;
    }

    if (dirty) {
      setConfirmDiscard(true);
      return;
    }

    onClose();
  };

  return (
    <>
      <Modal
        open={open}
        size="lg"
        title={mode === "create" ? "Nuevo producto" : "Editar producto"}
        closeBlocked={submitting}
        onClose={requestClose}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={requestClose}
              disabled={submitting}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              form={FORM_ID}
              loading={submitting}
              disabled={loadingProduct}
            >
              {mode === "create" ? "Crear producto" : "Guardar cambios"}
            </Button>
          </>
        }
      >
        {open && loadingProduct ? (
          <LoadingState label="Cargando producto">
            <Skeleton height="240px" />
          </LoadingState>
        ) : null}
        {open && !loadingProduct ? (
          <div className={styles.formWrap}>
            {submitting ? (
              <BusyOverlay
                label={
                  mode === "create" ? "Creando producto..." : "Guardando cambios..."
                }
              />
            ) : null}
            <ProductForm
              key={formKey ?? product?.uuid ?? "create"}
              mode={mode}
              formId={FORM_ID}
              categories={categories}
              product={product}
              initialValues={initialValues}
              submitting={submitting}
              serverError={serverError}
              onCreate={onCreate}
              onUpdate={onUpdate}
              onDirtyChange={setDirty}
            />
          </div>
        ) : null}
      </Modal>
      <ConfirmDialog
        open={confirmDiscard}
        title="Cambios sin guardar"
        description="Hay modificaciones pendientes. Si cerrás el formulario, se perderán."
        confirmLabel="Descartar cambios"
        onCancel={() => setConfirmDiscard(false)}
        onConfirm={() => {
          setConfirmDiscard(false);
          setDirty(false);
          onClose();
        }}
      />
    </>
  );
}
