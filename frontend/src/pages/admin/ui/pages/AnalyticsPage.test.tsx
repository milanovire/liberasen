import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { AdminAnalyticsPage } from "./AnalyticsPage";
import { userApiClient } from "../../../../entities/user/api/userApi";
import { orderApiClient } from "../../../../entities/order/api/orderApi";
import { hotelApi } from "../../../../entities/hotel/api/hotelApi";
import type { AdminUser } from "../../../../entities/user/model/types";
import type { Order } from "../../../../entities/order/model/types";
import type { Hotel } from "../../../../entities/hotel/model/types";

vi.mock("../../../../entities/user/api/userApi", () => ({
  userApiClient: { getAllUsers: vi.fn() },
}));
vi.mock("../../../../entities/order/api/orderApi", () => ({
  orderApiClient: { getAllOrders: vi.fn() },
}));
vi.mock("../../../../entities/hotel/api/hotelApi", () => ({
  hotelApi: { getAllHotels: vi.fn() },
}));

const getUsersMock = vi.mocked(userApiClient.getAllUsers);
const getOrdersMock = vi.mocked(orderApiClient.getAllOrders);
const getHotelsMock = vi.mocked(hotelApi.getAllHotels);

const now = new Date();
const iso = (monthsAgo: number) =>
  new Date(now.getFullYear(), now.getMonth() - monthsAgo, 15).toISOString();

const users: AdminUser[] = [
  { id: 1, firstName: "A", lastName: "B", email: "a@x.com", phone: null, role: "USER", enabled: true, createdAt: null, updatedAt: null, travelAgentId: null },
  { id: 2, firstName: "C", lastName: "D", email: "c@x.com", phone: null, role: "ADMIN", enabled: false, createdAt: null, updatedAt: null, travelAgentId: null },
  { id: 3, firstName: "E", lastName: "F", email: "e@x.com", phone: null, role: "TRAVEL_AGENT", enabled: true, createdAt: null, updatedAt: null, travelAgentId: 7 },
];

const orders: Order[] = [
  { id: 1, bookingId: null, userId: 1, amount: 100, currency: "USD", paymentStatus: "COMPLETED", paymentMethod: "CARD", transactionId: null, paymentReference: null, paymentDate: iso(1), failureReason: null, createdAt: iso(1), updatedAt: null },
  { id: 2, bookingId: null, userId: 2, amount: 50, currency: "USD", paymentStatus: "FAILED", paymentMethod: "BANK", transactionId: null, paymentReference: null, paymentDate: null, failureReason: null, createdAt: iso(2), updatedAt: null },
  { id: 3, bookingId: null, userId: 3, amount: 25, currency: "USD", paymentStatus: "COMPLETED", paymentMethod: "CARD", transactionId: null, paymentReference: null, paymentDate: iso(0), failureReason: null, createdAt: null, updatedAt: null },
];

const hotels: Hotel[] = [
  { id: 1, name: "H1", address: null, city: null, country: "France", description: null, rating: null, starRating: null, amenities: null, photos: null, isActive: null, createdAt: null, updatedAt: null },
  { id: 2, name: "H2", address: null, city: null, country: "France", description: null, rating: null, starRating: null, amenities: null, photos: null, isActive: null, createdAt: null, updatedAt: null },
  { id: 3, name: "H3", address: null, city: null, country: "Spain", description: null, rating: null, starRating: null, amenities: null, photos: null, isActive: null, createdAt: null, updatedAt: null },
];

describe("AdminAnalyticsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getUsersMock.mockResolvedValue(users);
    getOrdersMock.mockResolvedValue(orders);
    getHotelsMock.mockResolvedValue(hotels);
  });

  it("loads and renders analytics dashboard", async () => {
    render(<AdminAnalyticsPage />);
    expect(screen.getByText("Building analytics…")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("System Analytics")).toBeInTheDocument());
    expect(screen.getByText("Total revenue")).toBeInTheDocument();
    expect(screen.getByText("Payment success rate")).toBeInTheDocument();
    expect(screen.getByText("Users by role")).toBeInTheDocument();
    expect(screen.getByText("Hotels by country")).toBeInTheDocument();
    expect(screen.getByText("Platform totals")).toBeInTheDocument();
    expect(screen.getByText("67%")).toBeInTheDocument(); // 2/3 completed
  });

  it("shows error state", async () => {
    getUsersMock.mockRejectedValueOnce(new Error("analytics fail"));
    getOrdersMock.mockRejectedValue(new Error("x"));
    getHotelsMock.mockRejectedValue(new Error("x"));
    render(<AdminAnalyticsPage />);
    await waitFor(() => expect(screen.getByText("System Analytics")).toBeInTheDocument());
    expect(screen.getByText("0%")).toBeInTheDocument();
  });

  it("renders empty state gracefully", async () => {
    getUsersMock.mockResolvedValue([]);
    getOrdersMock.mockResolvedValue([]);
    getHotelsMock.mockResolvedValue([]);
    render(<AdminAnalyticsPage />);
    await waitFor(() => expect(screen.getByText("System Analytics")).toBeInTheDocument());
    expect(screen.getByText("0%")).toBeInTheDocument();
  });
});
