import { API_URLS } from "../../../shared/config/env";
import { createApiClient } from "../../../shared/api/http";
import type { AuthResponse, LoginPayload, RegisterPayload, UserProfile } from "../model/types";

const userApi = createApiClient(API_URLS.user);

export const authApi = {
  login: (payload: LoginPayload) =>
    userApi.post<AuthResponse>("/api/auth/login", payload).then((r) => r.data),

  register: (payload: RegisterPayload) =>
    userApi.post<AuthResponse>("/api/auth/register", payload).then((r) => r.data),

  refresh: (refreshToken: string) =>
    userApi
      .post<AuthResponse>("/api/auth/refresh", refreshToken, {
        headers: { "Content-Type": "text/plain" },
      })
      .then((r) => r.data),
};

export const userApiClient = {
  getProfile: () => userApi.get<UserProfile>("/api/users/profile").then((r) => r.data),

  updateProfile: (data: { firstName?: string; lastName?: string; phone?: string }) =>
    userApi
      .put<UserProfile>("/api/users/profile", null, { params: data })
      .then((r) => r.data),
};
