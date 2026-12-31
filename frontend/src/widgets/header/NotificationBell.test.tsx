import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { NotificationBell } from "./ui/NotificationBell";
import { notificationApiClient } from "../../entities/notification/api/notificationApi";
import { orderApiClient } from "../../entities/order/api/orderApi";
import type { AppNotification } from "../../entities/notification/model/types";
import type { Order } from "../../entities/order/model/types";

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

vi.mock("../../entities/order/api/orderApi", () => ({
  orderApiClient: { getOrderById: vi.fn() },
}));

const unreadMock = vi.mocked(notificationApiClient.getUnreadCount);
const byUserMock = vi.mocked(notificationApiClient.getByUser);
const markReadMock = vi.mocked(notificationApiClient.markAsRead);
const getOrderMock = vi.mocked(orderApiClient.getOrderById);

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
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route path="/" element={<NotificationBell />} />
        <Route path="/bookings" element={<div>BOOKINGS PAGE</div>} />
      </Routes>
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
    getOrderMock.mockResolvedValue({
      id: 7, bookingId: 3, userId: 5, amount: 200, currency: "USD",
      paymentStatus: "COMPLETED", paymentMethod: "CARD", transactionId: "TXN-1",
      paymentReference: "PAY-1", paymentDate: "2024-05-01T12:00:00Z",
      failureReason: null, createdAt: null, updatedAt: null,
    } as Order);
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

  it("shows payment/order detail actions for payment notifications", async () => {
    byUserMock.mockResolvedValue([
      notif({ id: "p1", type: "PAYMENT_COMPLETED", subject: "Payment Successful - Order #7", bookingId: "7" }),
      notif({ id: "b1", type: "BOOKING", subject: "Booking created", bookingId: "9" }),
    ]);
    unreadMock.mockResolvedValue(12);
    renderBell();
    await waitFor(() => screen.getByText("9+"));
    fireEvent.click(screen.getByRole("button", { name: "Notifications" }));

    expect(await screen.findByText("Payment details")).toBeInTheDocument();
    expect(screen.getByText("Order details")).toBeInTheDocument();

    fireEvent.click(screen.getByText("Payment details"));
    await waitFor(() => expect(getOrderMock).toHaveBeenCalledWith(7));
    expect(await screen.findByText("TXN-1")).toBeInTheDocument();
    expect(markReadMock).toHaveBeenCalledWith("p1");
  });

  it("navigates to bookings page on 'View orders'", async () => {
    byUserMock.mockResolvedValue([
      notif({ id: "p1", type: "PAYMENT_COMPLETED", subject: "Order #7 — Payment successful", bookingId: "7" }),
    ]);
    unreadMock.mockResolvedValue(1);
    renderBell();
    await waitFor(() => screen.getByText("1"));
    fireEvent.click(screen.getByRole("button", { name: "Notifications" }));

    fireEvent.click(await screen.findByText("View orders"));
    expect(await screen.findByText("BOOKINGS PAGE")).toBeInTheDocument();
    expect(markReadMock).toHaveBeenCalledWith("p1");
  });

  it("does not show detail actions for non-payment notifications", async () => {
    renderBell();
    await waitFor(() => screen.getByText("9+"));
    fireEvent.click(screen.getByRole("button", { name: "Notifications" }));
    await screen.findByText("First");
    expect(screen.queryByText("Payment details")).not.toBeInTheDocument();
    expect(screen.queryByText("Order details")).not.toBeInTheDocument();
  });

  it("tolerates api errors", async () => {
    unreadMock.mockRejectedValue(new Error("x"));
    byUserMock.mockRejectedValue(new Error("x"));
    renderBell();
    await waitFor(() => expect(unreadMock).toHaveBeenCalled());
    expect(screen.queryByText("9+")).toBeNull();
  });
});
