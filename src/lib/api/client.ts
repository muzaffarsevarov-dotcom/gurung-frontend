/**
 * Typed REST client.
 *
 * - Adds the JWT as `Authorization: Bearer <token>`.
 * - Normalises every failure (HTTP, network, timeout, bad JSON) into ApiError.
 * - Clears the session on 401 so the UI can redirect to /login.
 * - When NEXT_PUBLIC_USE_MOCK_API=true, the same request is answered by the
 *   in-browser mock adapter instead of the network, so endpoint modules stay
 *   identical in both modes.
 */

import { apiConfig } from "./config";
import { ApiError, defaultMessageForStatus, parseErrorBody } from "./errors";
import { tokenStore } from "./token";

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

type QueryValue = string | number | boolean | null | undefined;

export interface RequestOptions {
  /** Query parameters. Empty strings, null and undefined are skipped. */
  query?: object;
  /** JSON body. */
  body?: unknown;
  /** Send the Bearer token. Defaults to true. */
  auth?: boolean;
  signal?: AbortSignal;
  headers?: Record<string, string>;
}

export interface ApiRequest {
  method: HttpMethod;
  path: string;
  query: Record<string, string>;
  body: unknown;
  token: string | null;
}

type RequestTransport = (request: ApiRequest, signal?: AbortSignal) => Promise<unknown>;

type UnauthorizedListener = () => void;
const unauthorizedListeners = new Set<UnauthorizedListener>();

/** Called whenever an authenticated request comes back 401. */
export function onUnauthorized(listener: UnauthorizedListener): () => void {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

function isQueryValue(value: unknown): value is QueryValue {
  return (
    value === null ||
    value === undefined ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  );
}

function normaliseQuery(query: object | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!query) return result;
  for (const [key, value] of Object.entries(query)) {
    if (!isQueryValue(value) || value === null || value === undefined) continue;
    const text = String(value);
    if (text.trim() === "") continue;
    result[key] = text;
  }
  return result;
}

function buildUrl(path: string, query: Record<string, string>): string {
  const search = new URLSearchParams(query).toString();
  const normalisedPath = path.startsWith("/") ? path : `/${path}`;
  return `${apiConfig.baseUrl}${normalisedPath}${search ? `?${search}` : ""}`;
}

async function readBody(response: Response): Promise<unknown> {
  if (response.status === 204) return undefined;
  const text = await response.text();
  if (text.trim() === "") return undefined;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("json")) return text;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new ApiError({
      message: "The server sent a response we could not read.",
      status: response.status,
      code: "invalid_json",
      kind: "parse",
    });
  }
}

/** Unwraps the `ApiResponse<T>` envelope (`{ success, data }`) from either transport. Raw bodies pass through. */
function unwrapEnvelope(value: unknown): unknown {
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    const record = value as Record<string, unknown>;
    const keys = Object.keys(record);
    if ("data" in record && keys.every((key) => key === "data" || key === "meta" || key === "success" || key === "message")) {
      return record.data;
    }
  }
  return value;
}

const httpTransport: RequestTransport = async (request, signal) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort("timeout"), apiConfig.timeoutMs);
  const abortFromCaller = () => controller.abort("caller");
  signal?.addEventListener("abort", abortFromCaller, { once: true });

  const headers: Record<string, string> = { Accept: "application/json" };
  if (request.body !== undefined) headers["Content-Type"] = "application/json";
  if (request.token) headers.Authorization = `Bearer ${request.token}`;

  let response: Response;
  try {
    response = await fetch(buildUrl(request.path, request.query), {
      method: request.method,
      headers,
      body: request.body === undefined ? undefined : JSON.stringify(request.body),
      signal: controller.signal,
      cache: "no-store",
    });
  } catch {
    if (controller.signal.aborted) {
      const byCaller = controller.signal.reason === "caller";
      throw new ApiError({
        message: byCaller ? "The request was cancelled." : "The server took too long to respond.",
        code: byCaller ? "aborted" : "timeout",
        kind: byCaller ? "aborted" : "timeout",
      });
    }
    throw new ApiError({
      message: "We could not reach the server. Check your connection and try again.",
      code: "network_error",
      kind: "network",
    });
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", abortFromCaller);
  }

  const payload = await readBody(response);
  if (!response.ok) {
    const body = parseErrorBody(payload);
    throw new ApiError({
      message: body.message ?? defaultMessageForStatus(response.status),
      status: response.status,
      code: body.code ?? `http_${response.status}`,
      fieldErrors: body.fieldErrors,
    });
  }
  return payload;
};

let mockTransport: RequestTransport | null = null;

async function getMockTransport(): Promise<RequestTransport> {
  if (!mockTransport) {
    // Loaded lazily so the mock data never ships in the real-backend path's critical code.
    const mockModule = await import("@/lib/mock");
    mockTransport = mockModule.mockTransport;
  }
  return mockTransport;
}

async function request<T>(method: HttpMethod, path: string, options: RequestOptions = {}): Promise<T> {
  const useAuth = options.auth ?? true;
  const apiRequest: ApiRequest = {
    method,
    path,
    query: normaliseQuery(options.query),
    body: options.body,
    token: useAuth ? tokenStore.get() : null,
  };

  const transport = apiConfig.useMock ? await getMockTransport() : httpTransport;

  try {
    const result = await transport(apiRequest, options.signal);
    return unwrapEnvelope(result) as T;
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401 && apiRequest.token) {
        tokenStore.clear();
        unauthorizedListeners.forEach((listener) => listener());
      }
      throw error;
    }
    throw new ApiError({
      message: error instanceof Error ? error.message : "Unexpected error.",
      code: "unexpected_error",
      kind: "network",
    });
  }
}

export const apiClient = {
  get<T>(path: string, options?: Omit<RequestOptions, "body">): Promise<T> {
    return request<T>("GET", path, options);
  },
  post<T>(path: string, body?: unknown, options?: Omit<RequestOptions, "body">): Promise<T> {
    return request<T>("POST", path, { ...options, body });
  },
  put<T>(path: string, body?: unknown, options?: Omit<RequestOptions, "body">): Promise<T> {
    return request<T>("PUT", path, { ...options, body });
  },
  patch<T>(path: string, body?: unknown, options?: Omit<RequestOptions, "body">): Promise<T> {
    return request<T>("PATCH", path, { ...options, body });
  },
  delete<T = null>(path: string, options?: Omit<RequestOptions, "body">): Promise<T> {
    return request<T>("DELETE", path, options);
  },
};

export type ApiClient = typeof apiClient;
