import { cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach } from "vitest";
import { resetDemoFailureState } from "../features/demo/demo-failure";
import { resetProductUpdateLocks } from "../features/products/product-update-lock";
import { resetProductUpdateStatus } from "../features/products/product-update-status";
import { installMockApi, resetMockApi } from "./mock-api";

beforeEach(() => {
  document.documentElement.lang = "es-AR";
  installMockApi();
});

afterEach(() => {
  cleanup();
  resetMockApi();
  resetDemoFailureState();
  resetProductUpdateLocks();
  resetProductUpdateStatus();
});

if (!HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true;
  };
}

if (!HTMLDialogElement.prototype.close) {
  HTMLDialogElement.prototype.close = function close() {
    this.open = false;
    this.dispatchEvent(new Event("close"));
  };
}
