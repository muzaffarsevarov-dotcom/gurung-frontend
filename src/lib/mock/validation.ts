/**
 * Small, dependency-free body readers and error helpers for mock handlers.
 * They mirror the validation the real backend is expected to perform.
 */

import { ApiError } from "@/lib/api/errors";

export type Body = Record<string, unknown>;

export function asBody(value: unknown): Body {
  if (typeof value === "object" && value !== null && !Array.isArray(value)) return value as Body;
  return {};
}

export function readString(body: Body, key: string): string | undefined {
  const value = body[key];
  return typeof value === "string" ? value : undefined;
}

export function readTrimmed(body: Body, key: string): string {
  return (readString(body, key) ?? "").trim();
}

export function readBoolean(body: Body, key: string): boolean | undefined {
  const value = body[key];
  return typeof value === "boolean" ? value : undefined;
}

export function readStringArray(body: Body, key: string): string[] | undefined {
  const value = body[key];
  if (!Array.isArray(value)) return undefined;
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter((item) => item !== "");
}

export function readEnum<T extends string>(body: Body, key: string, allowed: readonly T[]): T | undefined {
  const value = body[key];
  return typeof value === "string" && (allowed as readonly string[]).includes(value) ? (value as T) : undefined;
}

export function isOneOf<T extends string>(value: string | undefined, allowed: readonly T[]): value is T {
  return value !== undefined && (allowed as readonly string[]).includes(value);
}

export function readPositiveInt(value: string | undefined, fallback: number, max = Number.MAX_SAFE_INTEGER): number {
  if (value === undefined) return fallback;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return Math.min(parsed, max);
}

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const USERNAME_PATTERN = /^[a-z0-9._]{3,24}$/;

/* Error factories --------------------------------------------------- */

export function validationError(fieldErrors: Record<string, string>): ApiError {
  return new ApiError({
    message: "Please check the highlighted fields.",
    status: 422,
    code: "validation_error",
    fieldErrors,
  });
}

export function unauthorized(message = "Please sign in to continue."): ApiError {
  return new ApiError({ message, status: 401, code: "unauthorized" });
}

export function forbidden(message = "You do not have permission to do this."): ApiError {
  return new ApiError({ message, status: 403, code: "forbidden" });
}

export function notFound(what = "Resource"): ApiError {
  return new ApiError({ message: `${what} not found.`, status: 404, code: "not_found" });
}

export function conflict(message: string, code = "conflict"): ApiError {
  return new ApiError({ message, status: 409, code });
}

export function badRequest(message: string, code = "bad_request"): ApiError {
  return new ApiError({ message, status: 400, code });
}

/** Throws a 422 if any field has an error. */
export function assertValid(fieldErrors: Record<string, string>): void {
  if (Object.keys(fieldErrors).length > 0) throw validationError(fieldErrors);
}
