export type HttpErrorKind = "http" | "network" | "invalid-response";

export class HttpError extends Error {
  readonly status: number | null;
  readonly messages: readonly string[];
  readonly kind: HttpErrorKind;

  constructor(
    message: string,
    options: {
      status: number | null;
      messages: readonly string[];
      kind: HttpErrorKind;
    },
  ) {
    super(message);
    this.name = "HttpError";
    this.status = options.status;
    this.messages = options.messages;
    this.kind = options.kind;
  }
}

export function isHttpError(error: unknown): error is HttpError {
  return error instanceof HttpError;
}

export function isAbortError(error: unknown): boolean {
  if (error instanceof DOMException && error.name === "AbortError") {
    return true;
  }

  if (typeof error !== "object" || error === null) {
    return false;
  }

  if ("name" in error && error.name === "CanceledError") {
    return true;
  }

  return "code" in error && error.code === "ERR_CANCELED";
}

function isSafeUserMessage(message: string): boolean {
  return (
    message.length > 0 &&
    message.length < 280 &&
    !message.includes("\n") &&
    !/\bat\s+\S+/.test(message)
  );
}

function fallbackForHttpError(error: HttpError, fallback: string): string {
  if (error.kind === "network") {
    return "No se pudo conectar con el servidor.";
  }

  if (error.status === 400) {
    return "La solicitud no es válida.";
  }

  if (error.status === 404) {
    return "No se encontró el recurso solicitado.";
  }

  if (error.status === 409) {
    return "La operación entra en conflicto con datos existentes.";
  }

  if (error.status !== null && error.status >= 500) {
    return "El servidor no pudo completar la operación.";
  }

  return fallback;
}

export function getErrorMessage(error: unknown, fallback: string): string {
  if (isAbortError(error)) {
    return fallback;
  }

  if (isHttpError(error)) {
    const message = error.messages[0] ?? error.message;
    return isSafeUserMessage(message)
      ? message
      : fallbackForHttpError(error, fallback);
  }

  if (error instanceof Error && isSafeUserMessage(error.message)) {
    return error.message;
  }

  return fallback;
}
