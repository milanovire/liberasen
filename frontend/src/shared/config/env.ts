export const API_URLS = {
  user: import.meta.env.VITE_USER_SERVICE_URL ?? "http://localhost:8081",
  booking: import.meta.env.VITE_BOOKING_SERVICE_URL ?? "http://localhost:8082",
  order: import.meta.env.VITE_ORDER_SERVICE_URL ?? "http://localhost:8083",
} as const;

export const AUTH_STORAGE_KEY = "liberasen_auth";
