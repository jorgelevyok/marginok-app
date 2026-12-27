import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { AppRoutes } from "../app/App";
import { queryKeys } from "../app/query-client";
import { CATEGORY_FIXTURES, PRODUCT_FIXTURES } from "../fixtures/catalog";
import {
  getAbortedProductListSearches,
  holdNextPatch,
  holdNextProductList,
} from "../test/mock-api";
import { renderAppWithHistory, renderWithRouter } from "../test/render";

const LACTEOS = CATEGORY_FIXTURES[1];
const YERBA = PRODUCT_FIXTURES[0];
const ACEITE = PRODUCT_FIXTURES[1];

describe("product list URL synchronization", () => {
  it("loads the list from URL parameters", async () => {
    renderWithRouter(
      <AppRoutes />,
      "/products?search=yerba&sort_by=name&sort_order=asc&page=1&limit=10",
    );

    expect(await screen.findByDisplayValue("yerba")).toBeInTheDocument();
    expect(await screen.findByText(YERBA.name)).toBeInTheDocument();
    expect(screen.queryByText(ACEITE.name)).not.toBeInTheDocument();
  });

  it("writes search, category, margin status and sorting to the URL", async () => {
    const user = userEvent.setup();
    const { router } = renderAppWithHistory(<AppRoutes />, ["/products"]);
    await screen.findByLabelText("Buscar");

    await user.type(screen.getByLabelText("Buscar"), "yerba");
    await waitFor(() => {
      expect(router.state.location.search).toContain("search=yerba");
    });

    await user.selectOptions(screen.getByLabelText("Categoría"), LACTEOS.uuid);
    await waitFor(() => {
      expect(router.state.location.search).toContain(
        `category_uuid=${LACTEOS.uuid}`,
      );
    });

    await user.selectOptions(screen.getByLabelText("Estado del margen"), "below");
    await waitFor(() => {
      expect(router.state.location.search).toContain("margin_status=below");
    });

    await user.selectOptions(screen.getByLabelText("Ordenar por"), "cost");
    await user.selectOptions(screen.getByLabelText("Orden"), "desc");
    await waitFor(() => {
      expect(router.state.location.search).toContain("sort_by=cost");
      expect(router.state.location.search).toContain("sort_order=desc");
    });
  });

  it("writes page and limit changes to the URL and resets the page after a filter", async () => {
    const user = userEvent.setup();
    const { router } = renderAppWithHistory(<AppRoutes />, ["/products"]);
    await screen.findByRole("table", { name: "Listado de productos" });

    await user.click(screen.getByRole("button", { name: "Página siguiente" }));
    await waitFor(() => {
      expect(router.state.location.search).toContain("page=2");
    });

    await user.selectOptions(screen.getByLabelText("Por página"), "20");
    await waitFor(() => {
      expect(router.state.location.search).toContain("limit=20");
      expect(router.state.location.search).not.toContain("page=2");
    });

    await user.click(screen.getByRole("button", { name: "Página siguiente" }));
    await user.selectOptions(screen.getByLabelText("Categoría"), LACTEOS.uuid);
    await waitFor(() => {
      expect(router.state.location.search).toContain(
        `category_uuid=${LACTEOS.uuid}`,
      );
      expect(router.state.location.search).not.toContain("page=");
    });
  });

  it("clears filters from the URL", async () => {
    const user = userEvent.setup();
    const { router } = renderAppWithHistory(<AppRoutes />, [
      "/products?search=yerba&page=1",
    ]);
    await screen.findByDisplayValue("yerba");

    await user.click(screen.getByRole("button", { name: "Limpiar filtros" }));
    await waitFor(() => {
      expect(router.state.location.search).toBe("");
    });
    expect(screen.getByLabelText("Buscar")).toHaveValue("");
  });

  it("normalizes invalid parameters without sending them to the API", async () => {
    const { router } = renderAppWithHistory(<AppRoutes />, [
      "/products?page=0&limit=101&sort_by=stock&category_uuid=lacteos",
    ]);

    expect(
      await screen.findByRole("table", { name: "Listado de productos" }),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(router.state.location.search).toBe("");
    });
  });

  it("keeps special characters in a shared search URL", async () => {
    renderWithRouter(<AppRoutes />, "/products?search=yerba%20%26%20mate");

    expect(await screen.findByDisplayValue("yerba & mate")).toBeInTheDocument();
  });

  it("restores filters, search text and page with back and forward", async () => {
    const user = userEvent.setup();
    const { router } = renderAppWithHistory(<AppRoutes />, ["/products"]);
    await screen.findByRole("table", { name: "Listado de productos" });

    await user.type(screen.getByLabelText("Buscar"), "yerba");
    expect(await screen.findByText(YERBA.name)).toBeInTheDocument();
    await waitFor(() => {
      expect(router.state.location.search).toContain("search=yerba");
    });

    await router.navigate(-1);
    await waitFor(() => {
      expect(screen.getByLabelText("Buscar")).toHaveValue("");
    });
    expect(await screen.findByText(ACEITE.name)).toBeInTheDocument();

    await router.navigate(1);
    await waitFor(() => {
      expect(screen.getByLabelText("Buscar")).toHaveValue("yerba");
    });
    expect(await screen.findByText(YERBA.name)).toBeInTheDocument();
  });

  it("cancels a pending debounce when navigating away from the typed search", async () => {
    const user = userEvent.setup();
    const { router } = renderAppWithHistory(<AppRoutes />, [
      "/products?search=yerba",
    ]);
    await screen.findByDisplayValue("yerba");

    await user.clear(screen.getByLabelText("Buscar"));
    await user.type(screen.getByLabelText("Buscar"), "aceite");
    await router.navigate("/products?search=yerba");
    await new Promise((resolve) => {
      window.setTimeout(resolve, 400);
    });

    expect(router.state.location.search).toContain("search=yerba");
    expect(screen.getByLabelText("Buscar")).toHaveValue("yerba");
    expect(screen.queryByText(ACEITE.name)).not.toBeInTheDocument();
  });

  it("opens a shared URL directly", async () => {
    renderWithRouter(
      <AppRoutes />,
      `/products?category_uuid=${LACTEOS.uuid}&margin_status=below&sort_by=cost&sort_order=desc&limit=10`,
    );

    expect(
      await screen.findByText("Leche entera La Serenísima 1 L"),
    ).toBeInTheDocument();
    expect(screen.queryByText(YERBA.name)).not.toBeInTheDocument();
  });

  it("builds a deterministic query key from the normalized filters", async () => {
    const { queryClient } = renderWithRouter(
      <AppRoutes />,
      "/products?search=yerba&limit=10",
    );
    await screen.findByText(YERBA.name);

    const keys = queryClient
      .getQueryCache()
      .findAll({ queryKey: queryKeys.products })
      .map((query) => query.queryKey);

    expect(keys).toContainEqual(
      queryKeys.productList({
        search: "yerba",
        sort_by: "name",
        sort_order: "asc",
        page: 1,
        limit: 10,
      }),
    );
  });

  it("cancels an obsolete list request when a newer search starts", async () => {
    const user = userEvent.setup();
    renderWithRouter(<AppRoutes />, "/products");
    await screen.findByRole("table", { name: "Listado de productos" });

    const searchA = holdNextProductList({ search: "yerba" });
    await user.type(screen.getByLabelText("Buscar"), "yerba");
    await waitFor(() => {
      expect(searchA.started()).toBe(true);
    });

    await user.clear(screen.getByLabelText("Buscar"));
    await user.type(screen.getByLabelText("Buscar"), "aceite");
    expect(await screen.findByText(ACEITE.name)).toBeInTheDocument();
    await waitFor(() => {
      expect(getAbortedProductListSearches()).toContain("yerba");
    });
  });

  it("keeps optimistic updates compatible with the active URL filters", async () => {
    const user = userEvent.setup();
    const hold = holdNextPatch();
    renderWithRouter(<AppRoutes />, "/products?search=yerba");
    await user.click(
      await screen.findByRole("button", { name: `Editar ${YERBA.name}` }),
    );

    const dialog = await screen.findByRole("dialog", { name: "Editar producto" });
    const nameField = dialog.querySelector("input");
    expect(nameField).not.toBeNull();
    await user.clear(screen.getByLabelText("Nombre del producto"));
    await user.type(
      screen.getByLabelText("Nombre del producto"),
      "Yerba mate Playadito 1 kg demo",
    );
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(
      await screen.findByText("Yerba mate Playadito 1 kg demo"),
    ).toBeInTheDocument();
    expect(screen.getByText("Guardado pendiente")).toBeInTheDocument();

    hold.release();
    expect(
      await screen.findByText("Producto actualizado correctamente."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Buscar")).toHaveValue("yerba");
  });
});
