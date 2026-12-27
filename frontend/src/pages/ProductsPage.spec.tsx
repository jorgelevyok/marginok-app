import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { CATEGORY_FIXTURES, PRODUCT_FIXTURES } from "../fixtures/catalog";
import { ProductsView } from "../features/products/ProductsView";
import { renderWithRouter } from "../test/render";

const successCatalog = {
  status: "success" as const,
  products: PRODUCT_FIXTURES,
  categories: CATEGORY_FIXTURES,
};

const mutationProps = {
  onCreate: async () => PRODUCT_FIXTURES[0],
  onUpdate: async () => PRODUCT_FIXTURES[0],
  onDelete: async () => undefined,
};

describe("ProductsView", () => {
  it("renders products with financial values and margin states", () => {
    renderWithRouter(
      <ProductsView
        catalog={successCatalog}
        onRetry={() => undefined}
        {...mutationProps}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Productos" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("table", { name: "Listado de productos" })).toBeInTheDocument();
    expect(screen.getByText("Aceite de girasol Cocinero 900 ml")).toBeInTheDocument();
    expect(screen.getAllByText("Cumple el objetivo").length).toBeGreaterThan(0);
  });

  it("searches by name and SKU", async () => {
    const user = userEvent.setup();
    renderWithRouter(
      <ProductsView
        catalog={successCatalog}
        onRetry={() => undefined}
        {...mutationProps}
      />,
    );

    await user.type(screen.getByLabelText("Buscar"), "Playadito");
    expect(screen.getByText("Yerba mate Playadito 1 kg")).toBeInTheDocument();
    expect(
      screen.queryByText("Aceite de girasol Cocinero 900 ml"),
    ).not.toBeInTheDocument();

    await user.clear(screen.getByLabelText("Buscar"));
    await user.type(screen.getByLabelText("Buscar"), "FIA-CAR-PIC-KG");
    expect(screen.getByText("Carne picada común por kg")).toBeInTheDocument();
    expect(
      screen.getByRole("table").textContent,
    ).toContain("Margen negativo");
  });

  it("filters by category and margin status", async () => {
    const user = userEvent.setup();
    renderWithRouter(
      <ProductsView
        catalog={successCatalog}
        onRetry={() => undefined}
        {...mutationProps}
      />,
    );

    await user.selectOptions(screen.getByLabelText("Categoría"), "Lácteos");
    expect(screen.getByText("Leche entera La Serenísima 1 L")).toBeInTheDocument();
    expect(
      screen.queryByText("Yerba mate Playadito 1 kg"),
    ).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Categoría"), "");
    await user.selectOptions(
      screen.getByLabelText("Estado del margen"),
      "undefined",
    );
    expect(screen.getByText("Harina 000 Cañuelas 1 kg")).toBeInTheDocument();
    expect(screen.getByRole("table").textContent).toContain("Margen indefinido");
    expect(screen.getByRole("table").textContent).toContain("Indefinido");
  });

  it("sorts products and paginates the list", async () => {
    const user = userEvent.setup();
    renderWithRouter(
      <ProductsView
        catalog={successCatalog}
        onRetry={() => undefined}
        {...mutationProps}
      />,
    );

    await user.selectOptions(screen.getByLabelText("Ordenar por"), "cost");
    await user.selectOptions(screen.getByLabelText("Orden"), "desc");
    expect(screen.getByText("Salame tandilero por kg")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Página siguiente" }));
    expect(screen.getByRole("button", { name: "Página 2" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("shows empty and no-result states", () => {
    renderWithRouter(
      <ProductsView
        catalog={{ status: "success", products: [], categories: CATEGORY_FIXTURES }}
        onRetry={() => undefined}
        {...mutationProps}
      />,
    );

    expect(screen.getByText("Todavía no hay productos")).toBeInTheDocument();
  });

  it("shows a no-result state when the search matches nothing", async () => {
    const user = userEvent.setup();
    renderWithRouter(
      <ProductsView
        catalog={successCatalog}
        onRetry={() => undefined}
        {...mutationProps}
      />,
    );
    await user.type(screen.getByLabelText("Buscar"), "producto-inexistente");
    expect(
      screen.getByText("No hay resultados para esa búsqueda"),
    ).toBeInTheDocument();
  });
});
