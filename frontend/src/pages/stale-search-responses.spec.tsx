import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { AppRoutes } from "../app/App";
import {
  getStartedProductListSearches,
  holdNextProductList,
} from "../test/mock-api";
import { renderWithRouter } from "../test/render";

const YERBA = "Yerba mate Playadito 1 kg";
const ACEITE = "Aceite de girasol Cocinero 900 ml";

async function searchFor(
  user: ReturnType<typeof userEvent.setup>,
  value: string,
) {
  const input = screen.getByLabelText("Buscar");
  await user.clear(input);
  await user.type(input, value);
}

describe("stale product search responses", () => {
  it("keeps the latest search results when an older response arrives later", async () => {
    const user = userEvent.setup();
    renderWithRouter(<AppRoutes />, "/products");
    await screen.findByRole("table", { name: "Listado de productos" });

    const searchA = holdNextProductList({ search: "yerba", ignoreAbort: true });
    await searchFor(user, "yerba");
    await waitFor(() => {
      expect(searchA.started()).toBe(true);
    });
    expect(getStartedProductListSearches()).toContain("yerba");

    const searchB = holdNextProductList({ search: "aceite", ignoreAbort: true });
    await searchFor(user, "aceite");
    await waitFor(() => {
      expect(searchB.started()).toBe(true);
    });

    searchB.release();
    expect(await screen.findByText(ACEITE)).toBeInTheDocument();
    expect(screen.queryByText(YERBA)).not.toBeInTheDocument();
    expect(
      await screen.findByText("Mostrando 1–1 de 1 resultados"),
    ).toBeInTheDocument();
    expect(screen.getByText("1 producto")).toBeInTheDocument();

    searchA.release();
    await waitFor(() => {
      expect(screen.getByText(ACEITE)).toBeInTheDocument();
    });
    expect(screen.queryByText(YERBA)).not.toBeInTheDocument();
    expect(screen.getByText("1 producto")).toBeInTheDocument();
    expect(screen.getByText("Mostrando 1–1 de 1 resultados")).toBeInTheDocument();
  });

  it("ignores an older search error after the current search succeeds", async () => {
    const user = userEvent.setup();
    renderWithRouter(<AppRoutes />, "/products");
    await screen.findByRole("table", { name: "Listado de productos" });

    const searchA = holdNextProductList({ search: "yerba", ignoreAbort: true });
    await searchFor(user, "yerba");
    await waitFor(() => {
      expect(searchA.started()).toBe(true);
    });

    const searchB = holdNextProductList({ search: "aceite", ignoreAbort: true });
    await searchFor(user, "aceite");
    await waitFor(() => {
      expect(searchB.started()).toBe(true);
    });

    searchB.release();
    expect(await screen.findByText(ACEITE)).toBeInTheDocument();

    searchA.fail(500, "La búsqueda anterior falló.");
    await waitFor(() => {
      expect(screen.getByText(ACEITE)).toBeInTheDocument();
    });
    expect(screen.queryByText("La búsqueda anterior falló.")).not.toBeInTheDocument();
    expect(
      screen.queryByText("No se pudieron cargar los productos"),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Mostrando 1–1 de 1 resultados")).toBeInTheDocument();
  });
});
