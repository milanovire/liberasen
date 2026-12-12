import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { AdminNotificationsPage } from "./NotificationsPage";
import { notificationApiClient } from "../../../../entities/notification/api/notificationApi";
import type { AppNotification } from "../../../../entities/notification/model/types";

vi.mock("../../../../entities/notification/api/notificationApi", () => ({
  notificationApiClient: {
    getAll: vi.fn(),
    retryFailed: vi.fn(),
    markSent: vi.fn(),
  },
}));

const getAllMock = vi.mocked(notificationApiClient.getAll);
const retryMock = vi.mocked(notificationApiClient.retryFailed);
const markSentMock = vi.mocked(notificationApiClient.markSent);

const mkNotif = (over: Partial<AppNotification>): AppNotification => ({
  id: "n1",
  userId: 1,
  userEmail: "user@example.com",
  userFirstName: "Ann",
  userLastName: "Lee",
  type: "BOOKING",
  subject: "Booking confirmed",
  content: null,
  bookingId: "55",
  bookingType: null,
  bookingDetails: null,
  status: "SENT",
  errorMessage: null,
  read: null,
  readAt: null,
  createdAt: "2024-05-01T10:00:00Z",
  sentAt: null,
  scheduledFor: null,
  retryCount: 0,
  maxRetries: 3,
  ...over,
});

const notifications: AppNotification[] = [
  mkNotif({ id: "n1", status: "SENT" }),
  mkNotif({ id: "n2", status: "FAILED", subject: "Payment failed", errorMessage: "SMTP timeout error occurred", retryCount: 2 }),
  mkNotif({ id: "n3", status: "PENDING", type: "REMINDER", subject: "Reminder", userEmail: "bob@example.com", userFirstName: null, userLastName: null, bookingId: null }),
];

describe("AdminNotificationsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getAllMock.mockResolvedValue(notifications);
    retryMock.mockResolvedValue(undefined as never);
    markSentMock.mockResolvedValue(undefined as never);
  });

  it("loads notifications with stats", async () => {
    render(<AdminNotificationsPage />);
    expect(screen.getByText("Loading notifications…")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("Booking confirmed")).toBeInTheDocument());
    expect(screen.getByText("Payment failed")).toBeInTheDocument();
    expect(screen.getByText("3 of 3 notifications")).toBeInTheDocument();
    expect(screen.getByText("Failed")).toBeInTheDocument();
  });

  it("shows error and retries", async () => {
    getAllMock.mockRejectedValueOnce(new Error("fail"));
    render(<AdminNotificationsPage />);
    await waitFor(() => expect(screen.getByText("Something went wrong")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => expect(screen.getByText("Booking confirmed")).toBeInTheDocument());
  });

  it("filters by status and type", async () => {
    render(<AdminNotificationsPage />);
    await waitFor(() => screen.getByText("Booking confirmed"));

    fireEvent.change(screen.getByLabelText("Status"), { target: { value: "FAILED" } });
    expect(screen.queryByText("Booking confirmed")).not.toBeInTheDocument();
    expect(screen.getByText("Payment failed")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Status"), { target: { value: "ALL" } });
    fireEvent.change(screen.getByLabelText("Type"), { target: { value: "REMINDER" } });
    expect(screen.queryByText("Booking confirmed")).not.toBeInTheDocument();
    expect(screen.getByText("bob@example.com")).toBeInTheDocument();
  });

  it("filters by search text", async () => {
    render(<AdminNotificationsPage />);
    await waitFor(() => screen.getByText("Booking confirmed"));
    fireEvent.change(screen.getByPlaceholderText("Search by subject, recipient, booking…"), {
      target: { value: "bob@example" },
    });
    expect(screen.queryByText("Booking confirmed")).not.toBeInTheDocument();
  });

  it("retries all failed notifications", async () => {
    render(<AdminNotificationsPage />);
    await waitFor(() => screen.getByText("Booking confirmed"));
    fireEvent.click(screen.getByRole("button", { name: "Retry all failed" }));
    await waitFor(() => expect(retryMock).toHaveBeenCalled());
    await waitFor(() => expect(getAllMock).toHaveBeenCalledTimes(2));
  });

  it("marks a pending notification as sent", async () => {
    render(<AdminNotificationsPage />);
    await waitFor(() => screen.getByText("bob@example.com"));
    const row = screen.getByText("bob@example.com").closest("tr")!;
    fireEvent.click(within(row).getByRole("button", { name: "Mark sent" }));
    await waitFor(() => expect(markSentMock).toHaveBeenCalledWith("n3"));
  });

  it("shows action error when markSent fails", async () => {
    markSentMock.mockRejectedValueOnce(new Error("mark fail"));
    render(<AdminNotificationsPage />);
    await waitFor(() => screen.getByText("bob@example.com"));
    const row = screen.getByText("bob@example.com").closest("tr")!;
    fireEvent.click(within(row).getByRole("button", { name: "Mark sent" }));
    await waitFor(() => expect(screen.getByText("mark fail")).toBeInTheDocument());
  });
});
