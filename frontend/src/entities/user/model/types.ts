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

export interface AdminUser {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  role: UserRole;
  enabled: boolean;
  createdAt: string | null;
  updatedAt: string | null;
  travelAgentId: number | null;
}

export interface UserAdminStats {
  users: number;
  managers: number;
  travelAgents: number;
  admins: number;
  total: number;
}

export interface RegisterClientPayload {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  country?: string;
  travelAgentId?: number | null;
}

export interface StaffPayload {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  password: string;
  role: "MANAGER" | "ADMIN" | "TRAVEL_AGENT";
  hotelId?: number | null;
}

export interface AuditLog {
  id: number;
  actorId: number | null;
  actorEmail: string | null;
  actorRole: string | null;
  action: string;
  targetType: string | null;
  targetId: string | null;
  details: string | null;
  createdAt: string | null;
}

export interface AuditLogPage {
  content: AuditLog[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export type AgentClientLinkStatus = "PENDING" | "ACTIVE" | "ENDED";

export interface AgentClientProfile {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  country: string | null;
  role: UserRole;
  enabled: boolean;
  createdAt: string | null;
  updatedAt: string | null;
  travelAgentId: number | null;
  notes: string | null;
  linkStatus: AgentClientLinkStatus | null;
}

export interface ClientSearchResult {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  role: UserRole;
  enabled: boolean;
  linked: boolean;
  linkStatus: string | null;
}

export interface AgentLinkRequest {
  id: number;
  agentId: number;
  agentFirstName: string | null;
  agentLastName: string | null;
  agentEmail: string | null;
  clientId: number;
  clientFirstName: string | null;
  clientLastName: string | null;
  clientEmail: string | null;
  status: AgentClientLinkStatus;
  createdAt: string | null;
}

export interface UpdateAgentClientPayload {
  firstName?: string;
  lastName?: string;
  phone?: string;
  country?: string;
  notes?: string;
}
