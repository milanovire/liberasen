import { API_URLS } from "../config/env";

export const avatarUrl = (userId: number | null | undefined, cacheKey?: string | number) =>
  userId != null
    ? `${API_URLS.user}/api/users/avatar/${userId}${cacheKey != null ? `?v=${cacheKey}` : ""}`
    : null;
