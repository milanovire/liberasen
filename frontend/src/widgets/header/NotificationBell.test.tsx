import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { NotificationBell } from "./ui/NotificationBell";
import { notificationApiClient } from "../../entities/notification/api/notificationApi";
import type { AppNotification } from "../../entities/notification/model/types";

const authState = vi.hoisted(() => ({
  user: { id: 5, email: "u@x.com", firstName: "U", lastName: "S", role: "USER", travelAgentId: null } as null | object,
  isAuthenticated: true,
}));

vi.mock("../../features/auth/model/AuthContext", () => ({
  useAuth: () => authState,
}));

vi.mock("../../entities/notification/api/notificationApi", () => ({
  notificationApiClient: {
    getUnreadCount: vi.fn(),
    getByUser: vi.fn(),
    markAsRead: vi.fn(),
  },
}));

const unreadMock = vi.mocked(notificationApiClient.getUnreadCount);
const byUserMock = vi.mocked(notificationApiClient.getByUser);
const markReadMock = vi.mocked(notificationApiClient.markAsRead);

const notif = (over: Partial<AppNotification>): AppNotification => ({
  id: "n1",
  userId: 5,
  userEmail: null,
  userFirstName: null,
  userLastName: null,
  type: "BOOKING",
  subject: "Hello",
  content: "Body text",
  bookingId: null,
  bookingType: null,
  bookingDetails: null,
  status: "SENT",
  errorMessage: null,
  read: false,
  readAt: null,
  createdAt: "2024-05-01T10:00:00Z",
  sentAt: null,
  scheduledFor: null,
  retryCount: null,
  maxRetries: null,
  ...over,
});

const renderBell = () =>
  render(
    <MemoryRouter>
      <NotificationBell />
    </MemoryRouter>,
  );

describe("NotificationBell", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authState.isAuthenticated = true;
    authState.user = { id: 5, email: "u@x.com", firstName: "U", lastName: "S", role: "USER", travelAgentId: null };
    unreadMock.mockResolvedValue(12);
    byUserMock.mockResolvedValue([notif({ id: "n1", subject: "First", createdAt: "2024-01-01" }), notif({ id: "n2", subject: "Second", createdAt: "2024-02-01", read: true })]);
    markReadMock.mockResolvedValue(undefined as never);
  });

  it("renders nothing when logged out", () => {
    authState.isAuthenticated = false;
    authState.user = null;
    const { container } = renderBell();
    expect(container.innerHTML).toBe("");
  });

  it("shows unread badge capped at 9+", async () => {
    renderBell();
    await waitFor(() => expect(screen.getByText("9+")).toBeInTheDocument());
    expect(unreadMock).toHaveBeenCalledWith(5);
    expect(byUserMock).toHaveBeenCalledWith(5);
  });

  it("opens dropdown sorted by date and marks item read", async () => {
    renderBell();
    await waitFor(() => screen.getByText("9+"));
    fireEvent.click(screen.getByRole("button", { name: "Notifications" }));

    const items = await screen.findAllByText(/First|Second/);
    expect(items[0]).toHaveTextContent("Second"); 

    fireEvent.click(screen.getByText("First"));
    await waitFor(() => expect(markReadMock).toHaveBeenCalledWith("n1"));
    await waitFor(() =>
      expect(screen.getByText("First").closest("button")).not.toHaveClass("notif-bell__item--unread"),
    );
  });

  it("shows empty state in dropdown", async () => {
    byUserMock.mockResolvedValue([]);
    unreadMock.mockResolvedValue(0);
    renderBell();
    await waitFor(() => expect(unreadMock).toHaveBeenCalled());
    fireEvent.click(screen.getByRole("button", { name: "Notifications" }));
    expect(await screen.findByText("No notifications yet")).toBeInTheDocument();
    expect(screen.queryByText("9+")).toBeNull();
  });

  it("closes dropdown on outside click", async () => {
    renderBell();
    await waitFor(() => screen.getByText("9+"));
    fireEvent.click(screen.getByRole("button", { name: "Notifications" }));
    expect(await screen.findByText("Notifications", { selector: ".notif-bell__header" })).toBeInTheDocument();
    fireEvent.mouseDown(document.body);
    await waitFor(() =>
      expect(screen.queryByText("No notifications yet")).not.toBeInTheDocument(),
    );
    expect(screen.queryByText("First")).not.toBeInTheDocument();
  });

  it("tolerates api errors", async () => {
    unreadMock.mockRejectedValue(new Error("x"));
    byUserMock.mockRejectedValue(new Error("x"));
    renderBell();
    await waitFor(() => expect(unreadMock).toHaveBeenCalled());
    expect(screen.queryByText("9+")).toBeNull();
  });
});
