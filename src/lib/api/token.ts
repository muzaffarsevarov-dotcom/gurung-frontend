/**
 * JWT storage. Kept in localStorage so a session survives reloads.
 * SSR-safe: every access checks for `window` first.
 */

const TOKEN_KEY = "gurung.auth.token";

type TokenListener = (token: string | null) => void;

const listeners = new Set<TokenListener>();
let memoryToken: string | null = null;

function hasStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export const tokenStore = {
  get(): string | null {
    if (!hasStorage()) return memoryToken;
    try {
      return window.localStorage.getItem(TOKEN_KEY);
    } catch {
      return memoryToken;
    }
  },

  set(token: string | null): void {
    memoryToken = token;
    if (hasStorage()) {
      try {
        if (token === null) window.localStorage.removeItem(TOKEN_KEY);
        else window.localStorage.setItem(TOKEN_KEY, token);
      } catch {
        // Storage can be unavailable (private mode, quota). The in-memory copy still works.
      }
    }
    listeners.forEach((listener) => listener(token));
  },

  clear(): void {
    tokenStore.set(null);
  },

  /** Subscribe to token changes (login, logout, 401). Returns an unsubscribe function. */
  subscribe(listener: TokenListener): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
