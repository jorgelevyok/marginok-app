import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { calculateProductMetrics } from "@marginok/shared";
import { describe, expect, it, vi } from "vitest";
import { AppRoutes } from "../app/App";
import { queryKeys } from "../app/query-client";
import { PRODUCT_FIXTURES } from "../fixtures/catalog";
import { formatMoney, formatPercent } from "../lib/format";
import {
  holdNextPatch,
  overrideNextPatchResponse,
} from "../test/mock-api";
import { renderWithRouter } from "../test/render";

const YERBA = PRODUCT_FIXTURES[0];
const ACEITE = PRODUCT_FIXTURES[1];
const AZUCAR = PRODUCT_FIXTURES[2];

function normalizeText(value: string): string {
  return value.replace(/\u00a0/g, " ");
}

async function openEdit(name: string) {
  const user = userEvent.setup();
  renderWithRouter(<AppRoutes />, "/products");
  await user.type(await screen.findByLabelText("Buscar"), name);
  await user.click(await screen.findByRole("button", { name: `Editar ${name}` }));
  const dialog = await screen.findByRole("dialog", { name: "Editar producto" });
  return { user, dialog };
}

describe("optimistic product updates", () => {
  it("shows the new values before the server responds", async () => {
    const hold = holdNextPatch();
    const { user, dialog } = await openEdit(YERBA.name);
    const nameField = within(dialog).getByLabelText("Nombre del producto");
    await user.clear(nameField);
    await user.type(nameField, "Yerba mate Playadito 1 kg demo");
    await user.click(within(dialog).getByRole("button", { name: "Guardar cambios" }));

    expect(
      await screen.findByText("Yerba mate Playadito 1 kg demo"),
    ).toBeInTheDocument();
    expect(screen.getByText("Guardado pendiente")).toBeInTheDocument();
    expect(
      screen.queryByText("Producto actualizado correctamente."),
    ).not.toBeInTheDocument();

    hold.release();
    expect(
      await screen.findByText("Producto actualizado correctamente."),
    ).toBeInTheDocument();
    expect(await screen.findByText("Actualización confirmada")).toBeInTheDocument();
  });

  it("recalculates financial indicators immediately with shared functions", async () => {
    const hold = holdNextPatch();
    const { user, dialog } = await openEdit(YERBA.name);
    const priceField = within(dialog).getByLabelText("Precio de venta");
    await user.clear(priceField);
    await user.type(priceField, "4500");
    await user.click(within(dialog).getByRole("button", { name: "Guardar cambios" }));

    const metrics = calculateProductMetrics({
      cost: YERBA.cost,
      salePrice: "4500.00",
      targetMargin: YERBA.target_margin,
    });
    const table = await screen.findByRole("table", { name: "Listado de productos" });
    expect(normalizeText(table.textContent ?? "")).toContain(
      normalizeText(formatMoney(metrics.profit)),
    );
    expect(normalizeText(table.textContent ?? "")).toContain(
      normalizeText(formatPercent(metrics.current_margin)),
    );
    expect(normalizeText(table.textContent ?? "")).toContain(
      normalizeText(formatMoney(metrics.suggested_price)),
    );
    expect(
      screen.queryByText("Producto actualizado correctamente."),
    ).not.toBeInTheDocument();

    hold.release();
    expect(
      await screen.findByText("Producto actualizado correctamente."),
    ).toBeInTheDocument();
  });

  it("reconciles the cache with the product returned by the backend", async () => {
    const hold = holdNextPatch();
    const serverProduct = {
      ...YERBA,
      name: "Nombre confirmado por el servidor",
      sale_price: "4500.00",
      ...calculateProductMetrics({
        cost: YERBA.cost,
        salePrice: "4500.00",
        targetMargin: YERBA.target_margin,
      }),
    };
    overrideNextPatchResponse(serverProduct);

    const { user, dialog } = await openEdit(YERBA.name);
    const nameField = within(dialog).getByLabelText("Nombre del producto");
    await user.clear(nameField);
    await user.type(nameField, "Nombre enviado por el cliente");
    await user.click(within(dialog).getByRole("button", { name: "Guardar cambios" }));

    expect(
      await screen.findByText("Nombre enviado por el cliente"),
    ).toBeInTheDocument();

    hold.release();
    expect(
      await screen.findByText("Producto actualizado correctamente."),
    ).toBeInTheDocument();
    await user.clear(screen.getByLabelText("Buscar"));
    await user.type(screen.getByLabelText("Buscar"), "confirmado");
    expect(
      await screen.findByText("Nombre confirmado por el servidor"),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Nombre enviado por el cliente"),
    ).not.toBeInTheDocument();
  });

  it("rolls back after HTTP 500 and keeps the attempted values", async () => {
    const hold = holdNextPatch();
    const { user, dialog } = await openEdit(YERBA.name);
    const nameField = within(dialog).getByLabelText("Nombre del producto");
    await user.clear(nameField);
    await user.type(nameField, "Nombre que no se persistió");
    await user.click(within(dialog).getByRole("button", { name: "Guardar cambios" }));

    expect(
      await screen.findByText("Nombre que no se persistió"),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Producto actualizado correctamente."),
    ).not.toBeInTheDocument();

    hold.fail(500, "El servidor no pudo completar la operación.");

    expect(
      await screen.findByText(
        /No se pudo actualizar el producto. Se restauraron los valores anteriores/,
      ),
    ).toBeInTheDocument();
    expect(await screen.findByText(YERBA.name)).toBeInTheDocument();
    expect(screen.getByText("Valores restaurados")).toBeInTheDocument();
    expect(
      screen.queryByText("Producto actualizado correctamente."),
    ).not.toBeInTheDocument();

    const retryDialog = await screen.findByRole("dialog", {
      name: "Editar producto",
    });
    expect(within(retryDialog).getByLabelText("Nombre del producto")).toHaveValue(
      "Nombre que no se persistió",
    );
    expect(
      within(retryDialog).getByText(
        "El servidor no pudo completar la operación.",
      ),
    ).toBeInTheDocument();

    const table = await screen.findByRole("table", { name: "Listado de productos" });
    expect(normalizeText(table.textContent ?? "")).toContain(
      normalizeText(formatMoney(YERBA.sale_price)),
    );
    expect(normalizeText(table.textContent ?? "")).toContain(
      normalizeText(formatMoney(YERBA.profit)),
    );
    expect(normalizeText(table.textContent ?? "")).toContain(
      normalizeText(formatPercent(YERBA.current_margin)),
    );

    await user.keyboard("{Escape}");
    expect(
      await screen.findByRole("dialog", { name: "Cambios sin guardar" }),
    ).toBeInTheDocument();
    await user.click(
      within(screen.getByRole("dialog", { name: "Cambios sin guardar" })).getByRole(
        "button",
        { name: "Cancelar" },
      ),
    );

    await user.click(
      within(retryDialog).getByRole("button", { name: "Guardar cambios" }),
    );
    expect(
      await screen.findByText("Producto actualizado correctamente."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("dialog", { name: "Editar producto" }),
    ).not.toBeInTheDocument();
  });

  it("rolls back after HTTP 409 and preserves the backend message", async () => {
    const hold = holdNextPatch();
    const { user, dialog } = await openEdit(YERBA.name);
    const skuField = within(dialog).getByLabelText("SKU");
    await user.clear(skuField);
    await user.type(skuField, ACEITE.sku);
    await user.click(within(dialog).getByRole("button", { name: "Guardar cambios" }));

    expect(await screen.findByText(ACEITE.sku)).toBeInTheDocument();
    hold.fail(409, "Ya existe un producto con ese SKU");

    expect(
      (await screen.findAllByText(/Ya existe un producto con ese SKU/)).length,
    ).toBeGreaterThan(0);
    expect(await screen.findByText(YERBA.sku)).toBeInTheDocument();
    expect(
      screen.queryByText("Producto actualizado correctamente."),
    ).not.toBeInTheDocument();
  });

  it("rolls back after a connection error", async () => {
    const hold = holdNextPatch();
    const { user, dialog } = await openEdit(YERBA.name);
    const priceField = within(dialog).getByLabelText("Precio de venta");
    await user.clear(priceField);
    await user.type(priceField, "4100");
    await user.click(within(dialog).getByRole("button", { name: "Guardar cambios" }));

    expect(
      normalizeText(
        (await screen.findByRole("table", { name: "Listado de productos" }))
          .textContent ?? "",
      ),
    ).toContain(normalizeText(formatMoney("4100.00")));

    hold.fail(null, "No se pudo conectar con el servidor.", "network");

    expect(
      await screen.findByText(
        /No se pudo actualizar el producto. Se restauraron los valores anteriores/,
      ),
    ).toBeInTheDocument();
    expect(
      normalizeText(
        (await screen.findByRole("table", { name: "Listado de productos" }))
          .textContent ?? "",
      ),
    ).toContain(normalizeText(formatMoney(YERBA.sale_price)));
  });

  it("invalidates product and dashboard queries after settling", async () => {
    const user = userEvent.setup();
    const { queryClient } = renderWithRouter(<AppRoutes />, "/products");
    const invalidate = vi.spyOn(queryClient, "invalidateQueries");
    await user.type(await screen.findByLabelText("Buscar"), YERBA.name);
    await user.click(
      await screen.findByRole("button", { name: `Editar ${YERBA.name}` }),
    );
    const dialog = await screen.findByRole("dialog", { name: "Editar producto" });
    await user.clear(within(dialog).getByLabelText("Nombre del producto"));
    await user.type(
      within(dialog).getByLabelText("Nombre del producto"),
      "Yerba invalidada",
    );
    await user.click(within(dialog).getByRole("button", { name: "Guardar cambios" }));

    expect(
      await screen.findByText("Producto actualizado correctamente."),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(invalidate).toHaveBeenCalledWith({ queryKey: queryKeys.products });
      expect(invalidate).toHaveBeenCalledWith({ queryKey: queryKeys.dashboard });
    });
  });

  it("blocks a second update of the same product while one is pending", async () => {
    const hold = holdNextPatch();
    const { user, dialog } = await openEdit(YERBA.name);
    await user.clear(within(dialog).getByLabelText("Nombre del producto"));
    await user.type(
      within(dialog).getByLabelText("Nombre del producto"),
      "Yerba pendiente",
    );
    await user.click(within(dialog).getByRole("button", { name: "Guardar cambios" }));

    expect(await screen.findByText("Yerba pendiente")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Editar Yerba pendiente" }),
    ).toBeDisabled();

    hold.release();
    expect(
      await screen.findByText("Producto actualizado correctamente."),
    ).toBeInTheDocument();
  });

  it("keeps a successful update of another product when one update fails", async () => {
    const user = userEvent.setup();
    renderWithRouter(<AppRoutes />, "/products");
    await screen.findByRole("table", { name: "Listado de productos" });

    const firstHold = holdNextPatch();
    await user.click(
      await screen.findByRole("button", { name: `Editar ${ACEITE.name}` }),
    );
    const aceiteDialogFail = await screen.findByRole("dialog", {
      name: "Editar producto",
    });
    await user.clear(within(aceiteDialogFail).getByLabelText("Nombre del producto"));
    await user.type(
      within(aceiteDialogFail).getByLabelText("Nombre del producto"),
      "Aceite que va a fallar",
    );
    await user.click(
      within(aceiteDialogFail).getByRole("button", { name: "Guardar cambios" }),
    );
    expect(await screen.findByText("Aceite que va a fallar")).toBeInTheDocument();
    expect(screen.getByText("Guardado pendiente")).toBeInTheDocument();

    const secondHold = holdNextPatch();
    await user.click(
      await screen.findByRole("button", { name: `Editar ${AZUCAR.name}` }),
    );
    const azucarDialog = await screen.findByRole("dialog", {
      name: "Editar producto",
    });
    await user.clear(within(azucarDialog).getByLabelText("Nombre del producto"));
    await user.type(
      within(azucarDialog).getByLabelText("Nombre del producto"),
      "Azucar confirmado",
    );
    await user.click(
      within(azucarDialog).getByRole("button", { name: "Guardar cambios" }),
    );
    expect(await screen.findByText("Azucar confirmado")).toBeInTheDocument();

    secondHold.release();
    expect(
      await screen.findByText("Producto actualizado correctamente."),
    ).toBeInTheDocument();

    firstHold.fail(500, "El servidor no pudo completar la operación.");
    expect(await screen.findByText(ACEITE.name)).toBeInTheDocument();
    expect(screen.getByText("Azucar confirmado")).toBeInTheDocument();
  });
});

describe("optimistic simulator updates", () => {
  it("updates the product immediately after confirming the simulation", async () => {
    const hold = holdNextPatch();
    const user = userEvent.setup();
    renderWithRouter(<AppRoutes />, "/simulator");
    await user.selectOptions(
      await screen.findByLabelText("Producto"),
      await screen.findByRole("option", { name: new RegExp(YERBA.name) }),
    );
    await user.click(screen.getByRole("button", { name: "10%" }));
    await user.click(screen.getByRole("button", { name: "Confirmar simulación" }));
    await user.click(screen.getByRole("button", { name: "Aplicar nuevos valores" }));
    await user.click(
      within(screen.getByRole("dialog", { name: "Aplicar nuevos valores" })).getByRole(
        "button",
        { name: "Aplicar nuevos valores" },
      ),
    );

    const current = screen
      .getByRole("heading", { level: 2, name: "Situación actual" })
      .closest("section");
    expect(normalizeText(current?.textContent ?? "")).toContain(
      normalizeText(formatMoney("3135.00")),
    );
    expect(
      screen.queryByText("Valores simulados aplicados correctamente."),
    ).not.toBeInTheDocument();

    hold.release();
    expect(
      await screen.findByText("Valores simulados aplicados correctamente."),
    ).toBeInTheDocument();
  });

  it("restores simulator values when the update fails", async () => {
    const hold = holdNextPatch();
    const user = userEvent.setup();
    renderWithRouter(<AppRoutes />, "/simulator");
    await user.selectOptions(
      await screen.findByLabelText("Producto"),
      await screen.findByRole("option", { name: new RegExp(YERBA.name) }),
    );
    await user.click(screen.getByRole("button", { name: "10%" }));
    await user.click(screen.getByRole("button", { name: "Confirmar simulación" }));
    await user.click(screen.getByRole("button", { name: "Aplicar nuevos valores" }));
    await user.click(
      within(screen.getByRole("dialog", { name: "Aplicar nuevos valores" })).getByRole(
        "button",
        { name: "Aplicar nuevos valores" },
      ),
    );

    const current = screen
      .getByRole("heading", { level: 2, name: "Situación actual" })
      .closest("section");
    expect(normalizeText(current?.textContent ?? "")).toContain(
      normalizeText(formatMoney("3135.00")),
    );

    hold.fail(500, "El servidor no pudo completar la operación.");
    expect(
      await screen.findByText(
        /No se pudo actualizar el producto. Se restauraron los valores anteriores/,
      ),
    ).toBeInTheDocument();
    expect(
      normalizeText(
        screen
          .getByRole("heading", { level: 2, name: "Situación actual" })
          .closest("section")?.textContent ?? "",
      ),
    ).toContain(normalizeText(formatMoney(YERBA.cost)));
    expect(
      screen.queryByText("Valores simulados aplicados correctamente."),
    ).not.toBeInTheDocument();
  });
});
