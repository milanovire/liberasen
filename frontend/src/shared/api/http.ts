import axios, {
  AxiosError,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from "axios";
import { API_URLS, AUTH_STORAGE_KEY } from "../config/env";
import type { AuthUser, StoredAuth, UserRole } from "./types";

export const readStoredAuth = (): StoredAuth | null => {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as StoredAuth) : null;
  } catch {
    return null;
  }
};

export const writeStoredAuth = (auth: StoredAuth | null): void => {
  if (auth) {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(auth));
  } else {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  }
};

const getAccessToken = (): string | null => readStoredAuth()?.accessToken ?? null;

interface AuthTokenResponse {
  accessToken: string;
  refreshToken: string;
  userId: number;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  travelAgentId?: number | null;
}

const toAuthUser = (res: AuthTokenResponse): AuthUser => ({
  id: res.userId,
  email: res.email,
  firstName: res.firstName,
  lastName: res.lastName,
  role: res.role,
  travelAgentId: res.travelAgentId ?? null,
});

const toStoredAuth = (res: AuthTokenResponse): StoredAuth => ({
  accessToken: res.accessToken,
  refreshToken: res.refreshToken,
  user: toAuthUser(res),
});

let refreshPromise: Promise<StoredAuth | null> | null = null;

const refreshStoredAuth = (): Promise<StoredAuth | null> => {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const current = readStoredAuth();
      if (!current?.refreshToken) return null;

      const response = await axios.post<AuthTokenResponse>(
        `${API_URLS.user}/api/auth/refresh`,
        current.refreshToken,
        { headers: { "Content-Type": "text/plain" } },
      );
      const next = toStoredAuth(response.data);
      writeStoredAuth(next);
      return next;
    })().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
};

type RetryableRequestConfig = InternalAxiosRequestConfig & { _retry?: boolean };

const clearAuthAndNotify = (): void => {
  writeStoredAuth(null);
  window.dispatchEvent(new CustomEvent("liberasen:unauthorized"));
};

export const createApiClient = (baseURL: string): AxiosInstance => {
  const client = axios.create({ baseURL });

  client.interceptors.request.use((config) => {
    const token = getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  client.interceptors.response.use(
    (response) => response,
    async (error: AxiosError<{ message?: string }>) => {
      const config = error.config as RetryableRequestConfig | undefined;

      if (error.response?.status === 401 && config && !config._retry) {
        config._retry = true;
        try {
          const refreshed = await refreshStoredAuth();
          if (refreshed) {
            return client.request(config);
          }
        } catch {
          // Refresh failed — fall through to the 401 handler below.
        }
      }

      if (error.response?.status === 401) {
        clearAuthAndNotify();
      }

      const message =
        error.response?.data?.message ??
        (error.response?.data as { error?: string } | undefined)?.error ??
        error.message ??
        "Request failed";
      return Promise.reject(new Error(message));
    },
  );

  return client;
};
