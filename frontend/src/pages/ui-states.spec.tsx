import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { AppRoutes } from "../app/App";
import { AppErrorBoundary } from "../app/AppErrorBoundary";
import { CATEGORY_FIXTURES, PRODUCT_FIXTURES } from "../fixtures/catalog";
import { HttpError } from "../api/http-error";
import { setHttpTransport } from "../api/http-client";
import {
  holdNextCreate,
  holdNextDashboard,
  holdNextPatch,
  holdNextProductDetail,
  holdNextProductList,
  installMockApi,
  installNetworkFailure,
} from "../test/mock-api";
import { renderWithRouter } from "../test/render";

const YERBA = PRODUCT_FIXTURES[0];
const ACEITE = PRODUCT_FIXTURES[1];
const LACTEOS = CATEGORY_FIXTURES[1];

describe("interface states", () => {
  it("shows the initial products loading state", async () => {
    const hold = holdNextProductList();
    renderWithRouter(<AppRoutes />, "/products");

    expect(screen.getByLabelText("Cargando productos")).toHaveAttribute(
      "aria-busy",
      "true",
    );
    expect(screen.queryByRole("table")).not.toBeInTheDocument();

    hold.release();
    expect(
      await screen.findByRole("table", { name: "Listado de productos" }),
    ).toBeInTheDocument();
  });

  it("keeps previous results visible during a background update", async () => {
    const user = userEvent.setup();
    renderWithRouter(<AppRoutes />, "/products");
    await screen.findByRole("table", { name: "Listado de productos" });

    const hold = holdNextProductList({ search: "yerba" });
    await user.type(screen.getByLabelText("Buscar"), "yerba");
    await waitFor(() => {
      expect(hold.started()).toBe(true);
    });

    expect(
      await screen.findByText(
        "Actualizando resultados. Los valores visibles corresponden a la consulta anterior.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(ACEITE.name)).toBeInTheDocument();
    expect(screen.getByRole("table", { name: "Listado de productos" })).toBeInTheDocument();
    expect(screen.getAllByText("Actualizando productos...").length).toBeGreaterThan(0);

    hold.release();
    expect(await screen.findByText(YERBA.name)).toBeInTheDocument();
  });

  it("shows a connection error and recovers after retry", async () => {
    installNetworkFailure();
    renderWithRouter(<AppRoutes />, "/products");

    expect(
      await screen.findByText("No se pudieron cargar los productos"),
    ).toBeInTheDocument();
    expect(screen.queryByText("Todavía no hay productos")).not.toBeInTheDocument();

    installMockApi();
    await userEvent.setup().click(screen.getByRole("button", { name: "Reintentar" }));
    expect(
      await screen.findByRole("table", { name: "Listado de productos" }),
    ).toBeInTheDocument();
  });

  it("shows a server error without treating it as an empty catalog", async () => {
    setHttpTransport(async () => {
      throw new HttpError("El servidor no pudo completar la operación.", {
        status: 500,
        messages: ["El servidor no pudo completar la operación."],
        kind: "http",
      });
    });
    renderWithRouter(<AppRoutes />, "/products");

    expect(
      await screen.findByText("No se pudieron cargar los productos"),
    ).toBeInTheDocument();
    expect(screen.getByText("El servidor no pudo completar la operación.")).toBeInTheDocument();
    expect(screen.queryByText("Todavía no hay productos")).not.toBeInTheDocument();
  });

  it("shows an empty catalog with a create action", async () => {
    installMockApi({ products: [] });
    renderWithRouter(<AppRoutes />, "/products");

    expect(await screen.findByText("Todavía no hay productos")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Crear primer producto" }),
    ).toBeInTheDocument();
  });

  it("distinguishes a search miss from a filter miss and can clear filters", async () => {
    const user = userEvent.setup();
    renderWithRouter(<AppRoutes />, "/products");
    await screen.findByLabelText("Buscar");

    await user.type(screen.getByLabelText("Buscar"), "producto-inexistente");
    expect(
      await screen.findByText("No hay resultados para esa búsqueda"),
    ).toBeInTheDocument();

    await user.click(screen.getAllByRole("button", { name: "Limpiar filtros" })[1]);
    expect(
      await screen.findByRole("table", { name: "Listado de productos" }),
    ).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Categoría"), LACTEOS.uuid);
    await user.selectOptions(screen.getByLabelText("Estado del margen"), "negative");
    expect(
      await screen.findByText("No hay productos con esos filtros"),
    ).toBeInTheDocument();
  });

  it("shows an empty dashboard without fake metrics", async () => {
    installMockApi({ products: [] });
    renderWithRouter(<AppRoutes />, "/dashboard");

    expect(
      await screen.findByText("Todavía no hay productos para resumir"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Indicadores principales" }),
    ).not.toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Ir a productos" }).length).toBeGreaterThan(0);
  });

  it("shows an empty simulator with a products action", async () => {
    installMockApi({ products: [], categories: CATEGORY_FIXTURES });
    renderWithRouter(<AppRoutes />, "/simulator");

    expect(await screen.findByText("No hay productos para simular")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ir a productos" })).toHaveAttribute(
      "href",
      "/products",
    );
  });

  it("shows a loader while creating a product", async () => {
    const user = userEvent.setup();
    renderWithRouter(<AppRoutes />, "/products");
    await user.click(await screen.findByRole("button", { name: "Nuevo producto" }));
    const dialog = await screen.findByRole("dialog", { name: "Nuevo producto" });
    const form = within(dialog);
    await user.type(form.getByLabelText("Nombre del producto"), "Galletitas loader");
    await user.type(form.getByLabelText("SKU"), "ALM-GAL-LOAD-TEST");
    await user.selectOptions(form.getByLabelText("Categoría"), CATEGORY_FIXTURES[0].uuid);
    await user.type(form.getByLabelText("Costo unitario"), "100");
    await user.type(form.getByLabelText("Precio de venta"), "150");
    await user.type(form.getByLabelText("Margen deseado"), "25");

    const hold = holdNextCreate();
    await user.click(form.getByRole("button", { name: "Crear producto" }));

    expect((await screen.findAllByLabelText("Creando producto...")).length).toBeGreaterThan(0);
    expect(dialog).toBeInTheDocument();

    hold.release();
    expect(
      await screen.findByText("Producto creado correctamente."),
    ).toBeInTheDocument();
  });

  it("shows product detail loading before the edit form", async () => {
    const user = userEvent.setup();
    renderWithRouter(<AppRoutes />, "/products");
    await user.type(await screen.findByLabelText("Buscar"), YERBA.name);
    const hold = holdNextProductDetail();
    await user.click(
      await screen.findByRole("button", { name: `Editar ${YERBA.name}` }),
    );

    expect(await screen.findByLabelText("Cargando producto")).toBeInTheDocument();
    hold.release();
    expect(await screen.findByLabelText("Nombre del producto")).toHaveValue(YERBA.name);
  });

  it("shows dashboard loading before the indicators", async () => {
    const hold = holdNextDashboard();
    renderWithRouter(<AppRoutes />, "/dashboard");

    expect(screen.getByLabelText("Cargando resumen")).toBeInTheDocument();
    hold.release();
    expect(
      await screen.findByRole("region", { name: "Indicadores principales" }),
    ).toBeInTheDocument();
  });

  it("keeps a pending save visible and confirms success only after the backend", async () => {
    const user = userEvent.setup();
    const hold = holdNextPatch();
    renderWithRouter(<AppRoutes />, "/products");
    await user.type(await screen.findByLabelText("Buscar"), ACEITE.name);
    await user.click(
      await screen.findByRole("button", { name: `Editar ${ACEITE.name}` }),
    );
    await screen.findByRole("dialog", { name: "Editar producto" });
    const name = await screen.findByLabelText("Nombre del producto");
    await user.clear(name);
    await user.type(name, "Aceite pendiente");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(await screen.findByText("Guardado pendiente")).toBeInTheDocument();
    expect(
      screen.queryByText("Producto actualizado correctamente."),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("dialog", { name: "Editar producto" }),
    ).not.toBeInTheDocument();

    hold.release();
    expect(
      await screen.findByText("Producto actualizado correctamente."),
    ).toBeInTheDocument();
  });

  it("recovers an unexpected render error without exposing a stack trace", async () => {
    function Boom(): never {
      throw new Error("fallo interno de render\n    at Boom");
    }

    renderWithRouter(
      <AppErrorBoundary>
        <Boom />
      </AppErrorBoundary>,
      "/dashboard",
    );

    expect(
      screen.getByText("Ocurrió un problema al mostrar esta vista"),
    ).toBeInTheDocument();
    expect(screen.queryByText(/fallo interno de render/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeInTheDocument();
  });
});
