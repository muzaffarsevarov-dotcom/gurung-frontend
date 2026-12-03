import type { ApiErrorResponse } from "@/types";

type ApiErrorBody = Pick<ApiErrorResponse, "message" | "code" | "fieldErrors">;

export type ApiErrorKind = "http" | "network" | "timeout" | "aborted" | "parse";

/** Single error type thrown by every API call. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly kind: ApiErrorKind;
  readonly fieldErrors: Record<string, string>;

  constructor(params: {
    message: string;
    status?: number;
    code?: string;
    kind?: ApiErrorKind;
    fieldErrors?: Record<string, string>;
  }) {
    super(params.message);
    this.name = "ApiError";
    this.status = params.status ?? 0;
    this.code = params.code ?? "unknown_error";
    this.kind = params.kind ?? "http";
    this.fieldErrors = params.fieldErrors ?? {};
  }

  get isUnauthorized(): boolean {
    return this.status === 401;
  }

  get isForbidden(): boolean {
    return this.status === 403;
  }

  get isNotFound(): boolean {
    return this.status === 404;
  }

  get isConflict(): boolean {
    return this.status === 409;
  }

  get isValidation(): boolean {
    return this.status === 400 || this.status === 422;
  }
}

const DEFAULT_MESSAGES: Record<number, string> = {
  400: "The request was not valid.",
  401: "Your session has expired. Please sign in again.",
  403: "You do not have permission to do this.",
  404: "We could not find what you were looking for.",
  409: "This action conflicts with the current state.",
  422: "Please check the highlighted fields.",
  429: "Too many requests. Please wait a moment and try again.",
  500: "Something went wrong on our side. Please try again.",
  503: "The service is temporarily unavailable.",
};

export function defaultMessageForStatus(status: number): string {
  return DEFAULT_MESSAGES[status] ?? `Request failed with status ${status}.`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Reads the backend's error body without trusting its shape. */
export function parseErrorBody(value: unknown): Partial<ApiErrorBody> {
  if (!isRecord(value)) return {};
  const result: Partial<ApiErrorBody> = {};
  if (typeof value.message === "string") result.message = value.message;
  else if (typeof value.detail === "string") result.message = value.detail;
  else if (typeof value.error === "string") result.message = value.error;
  if (typeof value.code === "string") result.code = value.code;
  if (isRecord(value.fieldErrors)) {
    const fieldErrors: Record<string, string> = {};
    for (const [key, fieldValue] of Object.entries(value.fieldErrors)) {
      if (typeof fieldValue === "string") fieldErrors[key] = fieldValue;
      else if (Array.isArray(fieldValue) && typeof fieldValue[0] === "string") fieldErrors[key] = fieldValue[0];
    }
    result.fieldErrors = fieldErrors;
  }
  return result;
}

/** Turns anything thrown into a message the UI can show. */
export function getErrorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}
