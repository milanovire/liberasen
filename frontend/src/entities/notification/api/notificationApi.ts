import { API_URLS } from "../../../shared/config/env";
import { createApiClient } from "../../../shared/api/http";
import type { AppNotification, NotificationStatus } from "../model/types";

const notificationApi = createApiClient(API_URLS.notification);

export const notificationApiClient = {
  getByStatus: (status: NotificationStatus) =>
    notificationApi
      .get<AppNotification[]>(`/api/notifications/status/${status}`)
      .then((r) => r.data),

  getByUser: (userId: number) =>
    notificationApi
      .get<AppNotification[]>(`/api/notifications/user/${userId}`)
      .then((r) => r.data),

  getAll: async (): Promise<AppNotification[]> => {
    const statuses: NotificationStatus[] = ["PENDING", "SENT", "FAILED", "RETRYING"];
    const results = await Promise.all(
      statuses.map((s) =>
        notificationApiClient.getByStatus(s).catch(() => [] as AppNotification[]),
      ),
    );
    const seen = new Set<string>();
    return results.flat().filter((n) => {
      if (seen.has(n.id)) return false;
      seen.add(n.id);
      return true;
    });
  },

  retryFailed: () =>
    notificationApi.post("/api/notifications/retry-failed").then((r) => r.data),

  markSent: (id: string) =>
    notificationApi.put(`/api/notifications/${id}/mark-sent`).then((r) => r.data),

  markAsRead: (id: string) =>
    notificationApi.put(`/api/notifications/${id}/read`).then((r) => r.data),

  getUnreadCount: (userId: number) =>
    notificationApi
      .get<number>(`/api/notifications/user/${userId}/unread-count`)
      .then((r) => r.data),
};
