import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { MemoryRouter } from "react-router-dom";
import { CatalogProvider } from "../features/catalog/CatalogProvider";
import type { MemoryCatalog } from "../features/catalog/catalog-memory";
import { ToastProvider } from "../features/notifications/ToastProvider";

export function renderWithRouter(
  ui: ReactElement,
  route = "/",
  initialCatalog?: MemoryCatalog,
) {
  return render(
    <CatalogProvider initialCatalog={initialCatalog}>
      <ToastProvider>
        <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
      </ToastProvider>
    </CatalogProvider>,
  );
}
