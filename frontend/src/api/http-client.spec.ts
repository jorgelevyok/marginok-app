import { afterEach, describe, expect, it } from "vitest";
import { z } from "zod";
import {
  requestEmpty,
  requestJson,
  resetHttpTransport,
  setHttpTransport,
} from "./http-client";
import { HttpError } from "./http-error";

const payloadSchema = z.object({
  data: z.object({
    ok: z.boolean(),
  }),
});

describe("http client", () => {
  afterEach(() => {
    resetHttpTransport();
  });

  it("parses a JSON response with the provided schema", async () => {
    setHttpTransport(async () => ({
      status: 200,
      data: { data: { ok: true } },
    }));

    await expect(
      requestJson({ method: "GET", path: "/health" }, payloadSchema),
    ).resolves.toEqual({ data: { ok: true } });
  });

  it("rejects a response that does not match the schema", async () => {
    setHttpTransport(async () => ({
      status: 200,
      data: { data: { ok: "yes" } },
    }));

    await expect(
      requestJson({ method: "GET", path: "/health" }, payloadSchema),
    ).rejects.toMatchObject({
      kind: "invalid-response",
    });
  });

  it("accepts an HTTP 204 response without content", async () => {
    setHttpTransport(async () => ({
      status: 204,
      data: "",
    }));

    await expect(
      requestEmpty({ method: "DELETE", path: "/products/1" }),
    ).resolves.toBeUndefined();
  });

  it("preserves backend validation messages", async () => {
    setHttpTransport(async () => {
      throw new HttpError("El valor monetario no puede ser negativo", {
        status: 400,
        messages: ["El valor monetario no puede ser negativo"],
        kind: "http",
      });
    });

    await expect(
      requestJson({ method: "POST", path: "/products", body: {} }, payloadSchema),
    ).rejects.toEqual(
      expect.objectContaining({
        status: 400,
        messages: ["El valor monetario no puede ser negativo"],
      }),
    );
  });

  it("maps a connection failure to a network error", async () => {
    setHttpTransport(async () => {
      throw new Error("offline");
    });

    await expect(
      requestJson({ method: "GET", path: "/products" }, payloadSchema),
    ).rejects.toMatchObject({
      kind: "network",
      messages: ["No se pudo completar la solicitud."],
    });
  });
});
