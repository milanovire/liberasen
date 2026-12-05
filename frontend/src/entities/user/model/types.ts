import type { AuthUser, UserRole } from "../../../shared/api/types";

export type { AuthUser, UserRole };

export interface UserProfile extends AuthUser {
  phone: string | null;
  enabled: boolean;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface RegisterPayload {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  type: string;
  userId: number;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  travelAgentId: number | null;
}
