import { API_URLS } from "../../../shared/config/env";
import { createApiClient } from "../../../shared/api/http";
import type {
  AdminUser,
  AuthResponse,
  LoginPayload,
  ManagerPayload,
  RegisterPayload,
  UserAdminStats,
  UserProfile,
  UserRole,
} from "../model/types";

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

  getAllUsers: () => userApi.get<AdminUser[]>("/api/users").then((r) => r.data),

  getUsersByRole: (role: UserRole) =>
    userApi.get<AdminUser[]>(`/api/users/role/${role}`).then((r) => r.data),

  getAdminStats: () =>
    userApi.get<UserAdminStats>("/api/users/admin/stats").then((r) => r.data),

  updateUserRole: (id: number, role: UserRole) =>
    userApi
      .put<AdminUser>(`/api/users/${id}/role`, null, { params: { role } })
      .then((r) => r.data),

  updateUserStatus: (id: number, enabled: boolean) =>
    userApi
      .put<AdminUser>(`/api/users/${id}/status`, null, { params: { enabled } })
      .then((r) => r.data),

  getClientsByTravelAgent: (travelAgentId: number) =>
    userApi
      .get<AdminUser[]>(`/api/users/travel-agent/${travelAgentId}/clients`)
      .then((r) => r.data),

  createManager: (payload: ManagerPayload) =>
    userApi.post<AdminUser>("/api/users/admin/managers", payload).then((r) => r.data),

  deleteUser: (id: number) => userApi.delete(`/api/users/${id}`).then((r) => r.data),
};
