export type UserRole = "USER" | "ADMIN" | "MANAGER" | "TRAVEL_AGENT";

export interface AuthUser {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  travelAgentId: number | null;
  updatedAt?: string | null;
}

export interface StoredAuth {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
}

export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}
