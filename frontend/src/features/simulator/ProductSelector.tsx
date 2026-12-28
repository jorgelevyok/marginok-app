import type { Product } from "../../api/contracts";
import { Input, Select } from "../../components/ui";
import { filterProducts } from "./simulation";
import styles from "./Simulator.module.css";

interface ProductSelectorProps {
  products: readonly Product[];
  search: string;
  selectedUuid: string;
  onSearchChange: (value: string) => void;
  onSelect: (uuid: string) => void;
}

export function ProductSelector({
  products,
  search,
  selectedUuid,
  onSearchChange,
  onSelect,
}: ProductSelectorProps) {
  const matches = filterProducts(products, search);
  const selectedProduct = products.find(
    (product) => product.uuid === selectedUuid,
  );
  const options =
    selectedProduct &&
    !matches.some((product) => product.uuid === selectedProduct.uuid)
      ? [selectedProduct, ...matches]
      : matches;

  return (
    <div className={styles.selector}>
      <Input
        label="Buscar producto"
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        placeholder="Nombre o SKU"
        autoComplete="off"
      />
      <Select
        id="simulator-product"
        label="Producto"
        value={selectedUuid}
        placeholder="Seleccioná un producto"
        onChange={(event) => onSelect(event.target.value)}
        options={options.map((product) => ({
          value: product.uuid,
          label: `${product.name} · ${product.sku}`,
        }))}
      />
      {matches.length === 0 ? (
        <p className={styles.selectorNote} role="status">
          No hay productos que coincidan con esa búsqueda.
        </p>
      ) : null}
    </div>
  );
}
