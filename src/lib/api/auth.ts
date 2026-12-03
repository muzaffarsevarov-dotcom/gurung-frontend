import type { AuthResponse, LoginPayload, SignupPayload, User } from "@/types";
import { apiClient } from "./client";
import { tokenStore } from "./token";

export const authApi = {
  /** POST /auth/login — stores the returned JWT. */
  async login(payload: LoginPayload): Promise<AuthResponse> {
    const response = await apiClient.post<AuthResponse>("/auth/login", payload, { auth: false });
    tokenStore.set(response.token);
    return response;
  },

  /** POST /auth/signup — creates the account and signs in. */
  async signup(payload: SignupPayload): Promise<AuthResponse> {
    const response = await apiClient.post<AuthResponse>("/auth/signup", payload, { auth: false });
    tokenStore.set(response.token);
    return response;
  },

  /** GET /auth/me — the signed-in user. */
  me(signal?: AbortSignal): Promise<User> {
    return apiClient.get<User>("/auth/me", { signal });
  },

  /** POST /auth/logout — the token is cleared locally even if the call fails. */
  async logout(): Promise<void> {
    try {
      if (tokenStore.get()) await apiClient.post<null>("/auth/logout");
    } finally {
      tokenStore.clear();
    }
  },

  hasToken(): boolean {
    return tokenStore.get() !== null;
  },
};
