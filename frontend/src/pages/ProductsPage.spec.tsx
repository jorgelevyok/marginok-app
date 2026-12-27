import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ProductsPage } from "./ProductsPage";
import { installMockApi, installNetworkFailure } from "../test/mock-api";
import { renderWithRouter } from "../test/render";

describe("ProductsView", () => {
  it("renders products with financial values and margin states", async () => {
    renderWithRouter(<ProductsPage />, "/products");

    expect(
      await screen.findByRole("heading", { name: "Productos" }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("table", { name: "Listado de productos" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Aceite de girasol Cocinero 900 ml")).toBeInTheDocument();
    expect(screen.getAllByText("Cumple el objetivo").length).toBeGreaterThan(0);
  });

  it("searches by name and SKU", async () => {
    const user = userEvent.setup();
    renderWithRouter(<ProductsPage />, "/products");
    await screen.findByRole("table", { name: "Listado de productos" });

    await user.type(screen.getByLabelText("Buscar"), "Playadito");
    expect(await screen.findByText("Yerba mate Playadito 1 kg")).toBeInTheDocument();
    expect(
      screen.queryByText("Aceite de girasol Cocinero 900 ml"),
    ).not.toBeInTheDocument();

    await user.clear(screen.getByLabelText("Buscar"));
    await user.type(screen.getByLabelText("Buscar"), "FIA-CAR-PIC-KG");
    expect(await screen.findByText("Carne picada común por kg")).toBeInTheDocument();
    expect(screen.getByRole("table").textContent).toContain("Margen negativo");
  });

  it("filters by category and margin status", async () => {
    const user = userEvent.setup();
    renderWithRouter(<ProductsPage />, "/products");
    await screen.findByLabelText("Categoría");

    await user.selectOptions(screen.getByLabelText("Categoría"), "Lácteos");
    expect(
      await screen.findByText("Leche entera La Serenísima 1 L"),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Yerba mate Playadito 1 kg"),
    ).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Categoría"), "");
    await user.selectOptions(
      screen.getByLabelText("Estado del margen"),
      "undefined",
    );
    expect(await screen.findByText("Harina 000 Cañuelas 1 kg")).toBeInTheDocument();
    expect(screen.getByRole("table").textContent).toContain("Margen indefinido");
    expect(screen.getByRole("table").textContent).toContain("Indefinido");
  });

  it("sorts products and paginates the list", async () => {
    const user = userEvent.setup();
    renderWithRouter(<ProductsPage />, "/products");
    await screen.findByLabelText("Ordenar por");

    await user.selectOptions(screen.getByLabelText("Ordenar por"), "cost");
    await user.selectOptions(screen.getByLabelText("Orden"), "desc");
    expect(await screen.findByText("Salame tandilero por kg")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Página siguiente" }));
    expect(await screen.findByRole("button", { name: "Página 2" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("shows empty and no-result states", async () => {
    installMockApi({ products: [] });
    renderWithRouter(<ProductsPage />, "/products");

    expect(await screen.findByText("Todavía no hay productos")).toBeInTheDocument();
  });

  it("shows a no-result state when the search matches nothing", async () => {
    const user = userEvent.setup();
    renderWithRouter(<ProductsPage />, "/products");
    await screen.findByLabelText("Buscar");
    await user.type(screen.getByLabelText("Buscar"), "producto-inexistente");
    expect(
      await screen.findByText("No hay resultados para esa búsqueda"),
    ).toBeInTheDocument();
  });

  it("shows a connection error instead of an empty catalog", async () => {
    installNetworkFailure();
    renderWithRouter(<ProductsPage />, "/products");

    expect(
      await screen.findByText("No se pudieron cargar los productos"),
    ).toBeInTheDocument();
    expect(screen.queryByText("Todavía no hay productos")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeInTheDocument();
  });
});
