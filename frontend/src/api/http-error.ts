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

export function getErrorMessage(error: unknown, fallback: string): string {
  if (isHttpError(error)) {
    return error.messages[0] ?? error.message;
  }

  if (error instanceof Error && error.message.length > 0) {
    return error.message;
  }

  return fallback;
}
