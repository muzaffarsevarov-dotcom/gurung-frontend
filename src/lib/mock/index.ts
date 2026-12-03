/**
 * Mock API engine entry point.
 *
 * Receives the same request the HTTP transport would send, routes it to a
 * handler, persists the database, simulates latency and returns the response
 * in the backend's `ApiResponse<T>` envelope.
 */

import type { ApiRequest } from "@/lib/api/client";
import { apiConfig } from "@/lib/api/config";
import { ApiError } from "@/lib/api/errors";
import type { ApiResponse } from "@/types";
import { getDb, saveDb } from "./db";
import { mockRoutes, type MockRoute } from "./handlers";
import { asBody } from "./validation";

export { DEMO_ACCOUNTS, resetDb } from "./db";

interface CompiledRoute {
  route: MockRoute;
  regex: RegExp;
  keys: string[];
}

function compile(route: MockRoute): CompiledRoute {
  const keys: string[] = [];
  const source = route.pattern
    .split("/")
    .map((segment) => {
      if (segment.startsWith(":")) {
        keys.push(segment.slice(1));
        return "([^/]+)";
      }
      return segment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    })
    .join("/");
  return { route, regex: new RegExp(`^${source}/?$`), keys };
}

const compiledRoutes = mockRoutes.map(compile);

function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(new ApiError({ message: "The request was cancelled.", code: "aborted", kind: "aborted" }));
      },
      { once: true },
    );
  });
}

function randomLatency(): number {
  const { min, max } = apiConfig.mockLatencyMs;
  return Math.round(min + Math.random() * (max - min));
}

/** Clones a value so UI code can never mutate the mock database by reference. */
function clone<T>(value: T): T {
  return value === undefined ? value : (JSON.parse(JSON.stringify(value)) as T);
}

export async function mockTransport(request: ApiRequest, signal?: AbortSignal): Promise<ApiResponse<unknown>> {
  await delay(randomLatency(), signal);

  const path = request.path.split("?")[0] ?? request.path;
  let methodMismatch = false;

  for (const { route, regex, keys } of compiledRoutes) {
    const match = regex.exec(path);
    if (!match) continue;
    if (route.method !== request.method) {
      methodMismatch = true;
      continue;
    }
    const params: Record<string, string> = {};
    keys.forEach((key, index) => {
      params[key] = decodeURIComponent(match[index + 1] ?? "");
    });

    const db = getDb();
    try {
      const data = route.handler({ db, params, query: request.query, body: asBody(request.body), token: request.token });
      return { success: true, data: clone(data) };
    } finally {
      // Persist even when a handler throws after a partial change.
      saveDb();
    }
  }

  if (methodMismatch) {
    throw new ApiError({ message: `${request.method} is not allowed on ${path}.`, status: 405, code: "method_not_allowed" });
  }
  throw new ApiError({ message: `No mock endpoint for ${request.method} ${path}.`, status: 404, code: "not_found" });
}
