import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { authApi, userApiClient } from "../../../entities/user/api/userApi";
import type {
  AuthResponse,
  AuthUser,
  LoginPayload,
  RegisterPayload,
  UserProfile,
} from "../../../entities/user/model/types";
import { readStoredAuth, writeStoredAuth } from "../../../shared/api/http";
import type { StoredAuth } from "../../../shared/api/types";

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const toAuthUser = (res: AuthResponse): AuthUser => ({
  id: res.userId,
  email: res.email,
  firstName: res.firstName,
  lastName: res.lastName,
  role: res.role,
  travelAgentId: res.travelAgentId ?? null,
});

const toStoredAuth = (res: AuthResponse): StoredAuth => ({
  accessToken: res.accessToken,
  refreshToken: res.refreshToken,
  user: toAuthUser(res),
});

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [stored, setStored] = useState<StoredAuth | null>(() => readStoredAuth());
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const persist = useCallback((auth: StoredAuth | null) => {
    writeStoredAuth(auth);
    setStored(auth);
  }, []);

  const logout = useCallback(() => {
    persist(null);
    setProfile(null);
  }, [persist]);

  const refreshProfile = useCallback(async () => {
    try {
      const data = await userApiClient.getProfile();
      setProfile(data);
      setStored((prev) =>
        prev
          ? {
              ...prev,
              user: {
                id: data.id,
                email: data.email,
                firstName: data.firstName,
                lastName: data.lastName,
                role: data.role,
                travelAgentId: data.travelAgentId ?? null,
              },
            }
          : prev,
      );
    } catch {
      // Profile fetch is best-effort; auth state still comes from stored tokens.
    }
  }, []);

  useEffect(() => {
    const onUnauthorized = () => logout();
    window.addEventListener("liberasen:unauthorized", onUnauthorized);
    return () => window.removeEventListener("liberasen:unauthorized", onUnauthorized);
  }, [logout]);

  useEffect(() => {
    if (stored) void refreshProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = useCallback(
    async (payload: LoginPayload) => {
      setIsLoading(true);
      try {
        const res = await authApi.login(payload);
        persist(toStoredAuth(res));
        await refreshProfile();
      } finally {
        setIsLoading(false);
      }
    },
    [persist, refreshProfile],
  );

  const register = useCallback(
    async (payload: RegisterPayload) => {
      setIsLoading(true);
      try {
        const res = await authApi.register(payload);
        persist(toStoredAuth(res));
        await refreshProfile();
      } finally {
        setIsLoading(false);
      }
    },
    [persist, refreshProfile],
  );

  const user = useMemo<AuthUser | null>(() => {
    if (!stored) return null;
    if (profile) {
      return {
        id: profile.id,
        email: profile.email,
        firstName: profile.firstName,
        lastName: profile.lastName,
        role: profile.role,
        travelAgentId: profile.travelAgentId ?? null,
      };
    }
    return stored.user;
  }, [stored, profile]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(stored?.accessToken && user),
      isLoading,
      login,
      register,
      logout,
      refreshProfile,
    }),
    [user, stored, isLoading, login, register, logout, refreshProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};
