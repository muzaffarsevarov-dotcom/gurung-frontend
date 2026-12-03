/**
 * Environment-driven API configuration.
 * NEXT_PUBLIC_* variables are inlined at build time by Next.js.
 */

function readBoolean(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value.trim() === "") return fallback;
  return value.trim().toLowerCase() === "true";
}

function stripTrailingSlash(value: string): string {
  return value.endsWith("/") ? value.slice(0, -1) : value;
}

export const apiConfig = {
  baseUrl: stripTrailingSlash(process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1"),
  /** Mock mode is on unless NEXT_PUBLIC_USE_MOCK_API is explicitly "false". */
  useMock: readBoolean(process.env.NEXT_PUBLIC_USE_MOCK_API, true),
  externalChatUrl: (process.env.NEXT_PUBLIC_EXTERNAL_CHAT_URL ?? "").trim(),
  /** Request timeout for the real backend, in milliseconds. */
  timeoutMs: 15_000,
  /** Simulated network latency range for the mock adapter, in milliseconds. */
  mockLatencyMs: { min: 150, max: 450 },
} as const;

export type ApiConfig = typeof apiConfig;
