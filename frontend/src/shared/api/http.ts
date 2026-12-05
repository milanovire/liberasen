import axios, { AxiosError, type AxiosInstance } from "axios";
import { AUTH_STORAGE_KEY } from "../config/env";
import type { StoredAuth } from "./types";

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
    (error: AxiosError<{ message?: string }>) => {
      if (error.response?.status === 401) {
        writeStoredAuth(null);
        window.dispatchEvent(new CustomEvent("liberasen:unauthorized"));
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
