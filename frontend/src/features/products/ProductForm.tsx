import { useEffect, useMemo, type FormEvent } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  createProductSchema,
  updateProductSchema,
  type CreateProduct,
  type UpdateProduct,
} from "@marginok/shared";
import { useForm, useWatch, type FieldErrors } from "react-hook-form";
import type { Category, Product } from "../../api/contracts";
import { Input, Select } from "../../components/ui";
import { ProductFinancialPreview } from "./ProductFinancialPreview";
import {
  EMPTY_PRODUCT_FORM_VALUES,
  getDirtyProductPatch,
  normalizeProductFormValues,
  previewProductMetrics,
  productToFormValues,
  type ProductFormValues,
} from "./product-form-values";
import styles from "./ProductForm.module.css";

interface ProductFormProps {
  mode: "create" | "edit";
  formId: string;
  categories: readonly Category[];
  product?: Product;
  initialValues?: ProductFormValues;
  submitting?: boolean;
  serverError?: string | null;
  onCreate?: (input: CreateProduct) => Promise<void>;
  onUpdate?: (input: UpdateProduct) => Promise<void>;
  onDirtyChange?: (dirty: boolean) => void;
}

function fieldError(
  errors: FieldErrors<ProductFormValues>,
  name: keyof ProductFormValues,
): string | undefined {
  const message = errors[name]?.message;
  return typeof message === "string" ? message : undefined;
}

export function ProductForm({
  mode,
  formId,
  categories,
  product,
  initialValues,
  submitting = false,
  serverError = null,
  onCreate,
  onUpdate,
  onDirtyChange,
}: ProductFormProps) {
  const baselineValues = useMemo(
    () => (product ? productToFormValues(product) : EMPTY_PRODUCT_FORM_VALUES),
    [product],
  );
  const defaultValues = initialValues ?? baselineValues;

  const {
    register,
    handleSubmit,
    control,
    setValue,
    setError,
    setFocus,
    formState: { errors, isDirty },
  } = useForm<ProductFormValues, unknown, CreateProduct>({
    defaultValues,
    resolver:
      mode === "create"
        ? zodResolver(createProductSchema)
        : undefined,
    mode: "onSubmit",
    reValidateMode: "onChange",
    shouldFocusError: true,
  });

  const values = useWatch({ control, defaultValue: defaultValues });
  const currentValues = normalizeProductFormValues(values, defaultValues);
  const metrics = previewProductMetrics({
    cost: currentValues.cost,
    sale_price: currentValues.sale_price,
    target_margin: currentValues.target_margin,
  });
  const hasUnsavedChanges =
    mode === "edit"
      ? Object.keys(getDirtyProductPatch(currentValues, baselineValues)).length >
        0
      : isDirty;

  useEffect(() => {
    onDirtyChange?.(hasUnsavedChanges);
  }, [hasUnsavedChanges, onDirtyChange]);

  useEffect(() => {
    if (!serverError) {
      return;
    }

    const normalized = serverError.toLocaleLowerCase("es-AR");
    if (normalized.includes("sku")) {
      setError("sku", { type: "server", message: serverError });
      setFocus("sku");
      return;
    }

    if (normalized.includes("categoría") || normalized.includes("categoria")) {
      setError("category_uuid", { type: "server", message: serverError });
      setFocus("category_uuid");
      return;
    }

    setError("root", { type: "server", message: serverError });
  }, [serverError, setError, setFocus]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setFocus("name");
    });

    return () => window.cancelAnimationFrame(frame);
  }, [setFocus]);

  const applyZodIssues = (
    issues: ReadonlyArray<{ path: PropertyKey[]; message: string }>,
  ) => {
    let focused = false;

    for (const issue of issues) {
      const field = issue.path[0];

      if (
        field === "name" ||
        field === "sku" ||
        field === "category_uuid" ||
        field === "cost" ||
        field === "sale_price" ||
        field === "target_margin"
      ) {
        setError(field, { type: "schema", message: issue.message });
        if (!focused) {
          setFocus(field);
          focused = true;
        }
      } else {
        setError("root", { type: "schema", message: issue.message });
      }
    }
  };

  const submitCreate = handleSubmit(async (parsed) => {
    const result = createProductSchema.safeParse(parsed);

    if (!result.success) {
      applyZodIssues(result.error.issues);
      return;
    }

    await onCreate?.(result.data);
  });

  const submitEdit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const patch = getDirtyProductPatch(currentValues, baselineValues);
    const result = updateProductSchema.safeParse(patch);

    if (!result.success) {
      applyZodIssues(result.error.issues);
      return;
    }

    await onUpdate?.(result.data);
  };

  return (
    <form
      id={formId}
      className={styles.form}
      noValidate
      onSubmit={mode === "create" ? submitCreate : submitEdit}
    >
      <div className={styles.grid}>
        <Input
          label="Nombre del producto"
          autoComplete="off"
          disabled={submitting}
          required={mode === "create"}
          error={fieldError(errors, "name")}
          {...register("name")}
        />
        <Input
          label="SKU"
          autoComplete="off"
          disabled={submitting}
          required={mode === "create"}
          error={fieldError(errors, "sku")}
          {...register("sku")}
        />
        <Select
          label="Categoría"
          disabled={submitting}
          required={mode === "create"}
          placeholder="Seleccioná una categoría"
          error={fieldError(errors, "category_uuid")}
          options={categories.map((category) => ({
            value: category.uuid,
            label: category.name,
          }))}
          {...register("category_uuid")}
        />
        <Input
          label="Costo unitario"
          inputMode="decimal"
          autoComplete="off"
          disabled={submitting}
          required={mode === "create"}
          error={fieldError(errors, "cost")}
          {...register("cost")}
        />
        <Input
          label="Precio de venta"
          inputMode="decimal"
          autoComplete="off"
          disabled={submitting}
          required={mode === "create"}
          error={fieldError(errors, "sale_price")}
          {...register("sale_price")}
        />
        <Input
          label="Margen deseado"
          inputMode="decimal"
          autoComplete="off"
          disabled={submitting}
          required={mode === "create"}
          hint="Mayor o igual a 0 y menor a 100."
          error={fieldError(errors, "target_margin")}
          {...register("target_margin")}
        />
      </div>

      {errors.root?.message ? (
        <p className={styles.formError} role="alert">
          {errors.root.message}
        </p>
      ) : null}

      <ProductFinancialPreview
        metrics={metrics}
        targetMargin={
          values.target_margin === undefined ? "" : String(values.target_margin)
        }
        onUseSuggestedPrice={(price) => {
          setValue("sale_price", price, {
            shouldDirty: true,
            shouldValidate: mode === "create",
          });
        }}
      />
    </form>
  );
}
