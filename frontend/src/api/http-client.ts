import axios, { type AxiosResponse, isAxiosError } from "axios";
import type { ZodType } from "zod";
import { env } from "../config/env";
import { HttpError } from "./http-error";
import { buildQueryParams, type QueryParamValue } from "./query-params";

export type HttpMethod = "GET" | "POST" | "PATCH" | "DELETE";

export interface HttpRequestConfig {
  method: HttpMethod;
  path: string;
  query?: Record<string, QueryParamValue>;
  body?: unknown;
  signal?: AbortSignal;
  headers?: Record<string, string>;
}

export interface HttpResponse {
  status: number;
  data: unknown;
}

export type HttpTransport = (
  config: HttpRequestConfig,
) => Promise<HttpResponse>;

const apiClient = axios.create({
  baseURL: env.apiUrl,
  headers: {
    "Content-Type": "application/json",
  },
  validateStatus: (status) => status >= 200 && status < 300,
});

async function axiosTransport(
  config: HttpRequestConfig,
): Promise<HttpResponse> {
  const response: AxiosResponse<unknown> = await apiClient.request({
    method: config.method,
    url: config.path,
    params: config.query ? buildQueryParams(config.query) : undefined,
    data: config.body,
    signal: config.signal,
    headers: config.headers,
  });

  return {
    status: response.status,
    data: response.data,
  };
}

let transport: HttpTransport = axiosTransport;

export function setHttpTransport(next: HttpTransport): void {
  transport = next;
}

export function resetHttpTransport(): void {
  transport = axiosTransport;
}

function readMessages(payload: unknown): string[] {
  if (typeof payload !== "object" || payload === null || !("message" in payload)) {
    return [];
  }

  const message = payload.message;
  if (typeof message === "string" && message.length > 0) {
    return [message];
  }

  if (Array.isArray(message)) {
    return message.filter((item): item is string => typeof item === "string");
  }

  return [];
}

function toHttpError(error: unknown): HttpError {
  if (error instanceof DOMException && error.name === "AbortError") {
    throw error;
  }

  if (isAxiosError(error) && error.code === "ERR_CANCELED") {
    throw error;
  }

  if (error instanceof HttpError) {
    return error;
  }

  if (isAxiosError(error)) {

    if (!error.response) {
      return new HttpError("No se pudo conectar con el servidor.", {
        status: null,
        messages: ["No se pudo conectar con el servidor."],
        kind: "network",
      });
    }

    const messages = readMessages(error.response.data);
    const fallback =
      error.response.status >= 500
        ? "El servidor no pudo completar la operación."
        : "La solicitud fue rechazada.";

    return new HttpError(messages[0] ?? fallback, {
      status: error.response.status,
      messages: messages.length > 0 ? messages : [fallback],
      kind: "http",
    });
  }

  return new HttpError("No se pudo completar la solicitud.", {
    status: null,
    messages: ["No se pudo completar la solicitud."],
    kind: "network",
  });
}

export async function requestJson<T>(
  config: HttpRequestConfig,
  schema: ZodType<T>,
): Promise<T> {
  try {
    const response = await transport(config);

    if (response.status === 204) {
      throw new HttpError("La respuesta no incluye el contenido esperado.", {
        status: 204,
        messages: ["La respuesta no incluye el contenido esperado."],
        kind: "invalid-response",
      });
    }

    const parsed = schema.safeParse(response.data);
    if (!parsed.success) {
      throw new HttpError("La respuesta del servidor no tiene el formato esperado.", {
        status: response.status,
        messages: ["La respuesta del servidor no tiene el formato esperado."],
        kind: "invalid-response",
      });
    }

    return parsed.data;
  } catch (error) {
    throw toHttpError(error);
  }
}

export async function requestEmpty(config: HttpRequestConfig): Promise<void> {
  try {
    const response = await transport(config);

    if (response.status !== 204 && response.data !== "" && response.data != null) {
      return;
    }
  } catch (error) {
    throw toHttpError(error);
  }
}
