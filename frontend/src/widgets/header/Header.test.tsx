import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Header } from "./ui/Header";
import { bookingApiClient } from "../../entities/booking/api/bookingApi";
import { orderApiClient } from "../../entities/order/api/orderApi";
import type { Booking } from "../../entities/booking/model/types";

const authState = vi.hoisted(() => ({
  user: null as null | { 
    id: number; 
    email: string; 
    firstName: string; 
    lastName: string; 
    role: string; 
    travelAgentId: number | null 
  },
  isAuthenticated: false,
  logout: vi.fn(),
}));

vi.mock("../../features/auth/model/AuthContext", () => ({
  useAuth: () => authState,
}));

vi.mock("./ui/NotificationBell", () => ({
  NotificationBell: () => <div data-testid="bell" />,
}));

vi.mock("../../entities/booking/api/bookingApi", () => ({
  bookingApiClient: { getMyBookings: vi.fn() },
}));

vi.mock("../../entities/order/api/orderApi", () => ({
  orderApiClient: { getMyOrders: vi.fn() },
}));

const getBookingsMock = vi.mocked(bookingApiClient.getMyBookings);
const getOrdersMock = vi.mocked(orderApiClient.getMyOrders);

const mkBooking = (status: Booking["status"]): Booking => ({
  id: 1, userId: 1, bookingType: "HOTEL", status, bookingDate: null,
  holdExpiresAt: null, checkInDate: null, checkOutDate: null,
  departureDate: null, arrivalDate: null, originCity: null, destinationCity: null,
  hotelName: null, roomType: null, roomNumber: null, flightNumber: null,
  airline: null, taxiPickupAddress: null, taxiDestinationAddress: null,
  price: null, currency: null, passengerCount: null, specialRequests: null,
  travelAgentId: null, createdAt: null, updatedAt: null,
});

const renderHeader = () =>
  render(
    <MemoryRouter>
      <Header />
    </MemoryRouter>,
  );

describe("Header", () => {
  beforeEach(() => {
    authState.user = null;
    authState.isAuthenticated = false;
    getBookingsMock.mockResolvedValue([]);
    getOrdersMock.mockResolvedValue([]);
    vi.clearAllMocks();
  });

  it("renders logo and navigation", () => {
    renderHeader();
    expect(screen.getByRole("link", { name: /Liberasen/ })).toHaveAttribute("href", "/");
    for (const label of ["Home", "Destinations", "Hotels", "About Us"]) {
      expect(screen.getByRole("link", { name: label })).toBeInTheDocument();
    }
    expect(screen.getByTestId("bell")).toBeInTheDocument();
  });

  it("shows sign in/up when logged out", () => {
    renderHeader();
    expect(screen.getByRole("link", { name: "Sign In" })).toHaveAttribute("href", "/login");
    expect(screen.getByRole("link", { name: "Sign Up" })).toHaveAttribute("href", "/register");
  });

  it("shows user menu for regular user", () => {
    authState.isAuthenticated = true;
    authState.user = { id: 1, email: "u@x.com", firstName: "Ann", lastName: "Lee", role: "USER", travelAgentId: null };
    const { container } = renderHeader();
    expect(screen.getByRole("link", { name: "My Bookings" })).toHaveAttribute("href", "/bookings");
    expect(screen.queryByRole("link", { name: "Admin Panel" })).toBeNull();
    expect(container.querySelector('a[href="/profile"]')).not.toBeNull();
  });

  it("shows admin link for admin and hides bookings", () => {
    authState.isAuthenticated = true;
    authState.user = { id: 2, email: "a@x.com", firstName: "Root", lastName: "Admin", role: "ADMIN", travelAgentId: null };
    renderHeader();
    expect(screen.getByRole("link", { name: "Admin Panel" })).toHaveAttribute("href", "/admin");
    expect(screen.queryByRole("link", { name: "My Bookings" })).toBeNull();
  });

  it("shows pending-payment badge on My Bookings for reserved bookings", async () => {
    authState.isAuthenticated = true;
    authState.user = { id: 1, email: "u@x.com", firstName: "Ann", lastName: "Lee", role: "USER", travelAgentId: null };
    getBookingsMock.mockResolvedValue([
      mkBooking("RESERVED"),
      mkBooking("RESERVED"),
      mkBooking("PAID"),
      mkBooking("CANCELLED"),
    ]);
    renderHeader();
    await waitFor(() =>
      expect(screen.getAllByText("2").length).toBeGreaterThan(0),
    );
    expect(getBookingsMock).toHaveBeenCalled();
  });

  it("hides badge when reserved booking already has a completed order", async () => {
    authState.isAuthenticated = true;
    authState.user = { id: 1, email: "u@x.com", firstName: "Ann", lastName: "Lee", role: "USER", travelAgentId: null };
    getBookingsMock.mockResolvedValue([mkBooking("RESERVED")]);
    getOrdersMock.mockResolvedValue([
      { id: 5, bookingId: 1, userId: 1, amount: 200, currency: "USD", paymentStatus: "COMPLETED", paymentMethod: "CARD", transactionId: null, paymentReference: null, paymentDate: null, failureReason: null, createdAt: null, updatedAt: null },
    ]);
    const { container } = renderHeader();
    await waitFor(() => expect(getBookingsMock).toHaveBeenCalled());
    await waitFor(() => expect(getOrdersMock).toHaveBeenCalled());
    expect(container.querySelector(".header__nav-badge")).toBeNull();
  });

  it("hides badge when no reserved bookings", async () => {
    authState.isAuthenticated = true;
    authState.user = { id: 1, email: "u@x.com", firstName: "Ann", lastName: "Lee", role: "USER", travelAgentId: null };
    getBookingsMock.mockResolvedValue([mkBooking("PAID")]);
    const { container } = renderHeader();
    await waitFor(() => expect(getBookingsMock).toHaveBeenCalled());
    expect(container.querySelector(".header__nav-badge")).toBeNull();
  });

  it("logout button calls logout", () => {
    authState.isAuthenticated = true;
    authState.user = { id: 1, email: "u@x.com", firstName: "Ann", lastName: "Lee", role: "USER", travelAgentId: null };
    renderHeader();
    fireEvent.click(screen.getByRole("button", { name: "Log out" }));
    expect(authState.logout).toHaveBeenCalled();
  });

  it("burger toggles menu class", () => {
    renderHeader();
    const burger = screen.getByRole("button", { name: "Toggle menu" });
    fireEvent.click(burger);
    expect(burger.className).toContain("header__burger--open");
    fireEvent.click(burger);
    expect(burger.className).not.toContain("header__burger--open");
  });
});
