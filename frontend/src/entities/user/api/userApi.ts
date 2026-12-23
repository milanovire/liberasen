import { API_URLS } from "../../../shared/config/env";
import { createApiClient } from "../../../shared/api/http";
import type {
  AdminUser,
  AuditLogPage,
  AuthResponse,
  LoginPayload,
  RegisterClientPayload,
  StaffPayload,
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

  forgotPassword: (email: string) =>
    userApi.post("/api/auth/forgot-password", { email }).then((r) => r.data),

  resetPassword: (payload: { email: string; code: string; newPassword: string }) =>
    userApi.post("/api/auth/reset-password", payload).then((r) => r.data),
};

export const userApiClient = {
  getProfile: () => userApi.get<UserProfile>("/api/users/profile").then((r) => r.data),

  updateProfile: (data: { firstName?: string; lastName?: string; phone?: string }) =>
    userApi
      .put<UserProfile>("/api/users/profile", null, { params: data })
      .then((r) => r.data),

  getAllUsers: () => userApi.get<AdminUser[]>("/api/users").then((r) => r.data),

  getUserById: (id: number) =>
    userApi.get<AdminUser>(`/api/users/${id}`).then((r) => r.data),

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

  registerClientByAgent: (payload: RegisterClientPayload) =>
    userApi
      .post<AdminUser>("/api/users/travel-agent/register-client", payload)
      .then((r) => r.data),

  createStaffAccount: (payload: StaffPayload) =>
    userApi.post<AdminUser>("/api/users/admin/staff", payload).then((r) => r.data),

  deleteUser: (id: number) => userApi.delete(`/api/users/${id}`).then((r) => r.data),

  getAuditLogs: (params: { action?: string; actorEmail?: string; page?: number; size?: number }) =>
    userApi
      .get<AuditLogPage>("/api/users/admin/audit-logs", { params })
      .then((r) => r.data),

  uploadAvatar: (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return userApi.post("/api/users/profile/avatar", formData).then((r) => r.data);
  },

  deleteAvatar: () => userApi.delete("/api/users/profile/avatar").then((r) => r.data),
};
