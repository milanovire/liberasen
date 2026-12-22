import { API_URLS } from "../config/env";

/** Resolves backend-relative media paths (e.g. /api/hotels/public/...) to absolute URLs. */
export const resolveMediaUrl = (url: string | null | undefined): string | null => {
  if (!url) return null;
  if (/^https?:\/\//i.test(url) || url.startsWith("data:")) return url;
  if (url.startsWith("/")) return `${API_URLS.booking}${url}`;
  return url;
};
