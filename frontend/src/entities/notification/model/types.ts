export type NotificationStatus = "PENDING" | "SENT" | "FAILED" | "RETRYING";

export interface AppNotification {
  id: string;
  userId: number | null;
  userEmail: string | null;
  userFirstName: string | null;
  userLastName: string | null;
  type: string | null;
  subject: string | null;
  content: string | null;
  bookingId: string | null;
  bookingType: string | null;
  bookingDetails: string | null;
  status: NotificationStatus;
  errorMessage: string | null;
  read: boolean | null;
  readAt: string | null;
  createdAt: string | null;
  sentAt: string | null;
  scheduledFor: string | null;
  retryCount: number | null;
  maxRetries: number | null;
}
