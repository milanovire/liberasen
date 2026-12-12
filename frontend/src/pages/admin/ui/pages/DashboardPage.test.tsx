import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { AdminDashboardPage } from "./DashboardPage";
import { userApiClient } from "../../../../entities/user/api/userApi";
import { orderApiClient } from "../../../../entities/order/api/orderApi";
import { hotelApi } from "../../../../entities/hotel/api/hotelApi";
import { notificationApiClient } from "../../../../entities/notification/api/notificationApi";
import type { Order } from "../../../../entities/order/model/types";
import type { AppNotification } from "../../../../entities/notification/model/types";

vi.mock("../../../../entities/user/api/userApi", () => ({
  userApiClient: { getAdminStats: vi.fn() },
}));
vi.mock("../../../../entities/order/api/orderApi", () => ({
  orderApiClient: { getAllOrders: vi.fn(), getAdminStats: vi.fn() },
}));
vi.mock("../../../../entities/hotel/api/hotelApi", () => ({
  hotelApi: { getAllHotelsAdmin: vi.fn() },
}));
vi.mock("../../../../entities/notification/api/notificationApi", () => ({
  notificationApiClient: { getAll: vi.fn() },
}));

const userStatsMock = vi.mocked(userApiClient.getAdminStats);
const getAllOrdersMock = vi.mocked(orderApiClient.getAllOrders);
const orderStatsMock = vi.mocked(orderApiClient.getAdminStats);
const hotelsMock = vi.mocked(hotelApi.getAllHotelsAdmin);
const notifMock = vi.mocked(notificationApiClient.getAll);

const now = new Date();
const iso = (monthsAgo: number) =>
  new Date(now.getFullYear(), now.getMonth() - monthsAgo, 10).toISOString();

const mkOrder = (over: Partial<Order>): Order => ({
  id: 1,
  bookingId: null,
  userId: 1,
  amount: 100,
  currency: "USD",
  paymentStatus: "COMPLETED",
  paymentMethod: "CARD",
  transactionId: null,
  paymentReference: null,
  paymentDate: iso(0),
  failureReason: null,
  createdAt: iso(0),
  updatedAt: null,
  ...over,
});

const orders: Order[] = [
  mkOrder({ id: 1, amount: 100, paymentStatus: "COMPLETED", paymentDate: iso(0) }),
  mkOrder({ id: 2, amount: 50, paymentStatus: "PENDING", paymentDate: null, createdAt: iso(1) }),
  mkOrder({ id: 3, amount: 25, paymentStatus: "FAILED", paymentDate: null }),
];

const notifications = [
  { id: "n1", status: "FAILED" },
  { id: "n2", status: "SENT" },
] as AppNotification[];

describe("AdminDashboardPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    userStatsMock.mockResolvedValue({ users: 10, managers: 1, travelAgents: 2, admins: 1, total: 14 });
    hotelsMock.mockResolvedValue({ content: [], totalElements: 7, totalPages: 1, number: 0, size: 1 });
    getAllOrdersMock.mockResolvedValue(orders);
    orderStatsMock.mockResolvedValue({ pending: 1, processing: 0, completed: 1, failed: 1, refunded: 0, total: 3 });
    notifMock.mockResolvedValue(notifications);
  });

  it("loads dashboard with stats and charts", async () => {
    render(<AdminDashboardPage />);
    expect(screen.getByText("Loading dashboard…")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("Dashboard")).toBeInTheDocument());
    expect(screen.getByText("Total users")).toBeInTheDocument();
    expect(screen.getByText("Hotels")).toBeInTheDocument();
    expect(screen.getByText("Orders")).toBeInTheDocument();
    expect(screen.getByText("Failed notifications")).toBeInTheDocument();
    expect(screen.getByText("Orders by payment status")).toBeInTheDocument();
    expect(screen.getByText("14")).toBeInTheDocument(); 
    expect(screen.getByText("7")).toBeInTheDocument(); 
  });

  it("falls back to computed stats when API stats fail", async () => {
    userStatsMock.mockRejectedValue(new Error("x"));
    hotelsMock.mockRejectedValue(new Error("x"));
    orderStatsMock.mockRejectedValue(new Error("x"));
    getAllOrdersMock.mockRejectedValue(new Error("x"));
    notifMock.mockRejectedValue(new Error("x"));
    render(<AdminDashboardPage />);
    await waitFor(() => expect(screen.getByText("Dashboard")).toBeInTheDocument());
    expect(screen.getByText("Total users")).toBeInTheDocument();
  });

  it("shows error state", async () => {
    getAllOrdersMock.mockImplementation(() => {
      throw new Error("sync fail");
    });
    render(<AdminDashboardPage />);
    await waitFor(() => expect(screen.getByText("Something went wrong")).toBeInTheDocument());
  });
});
