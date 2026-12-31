import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { BookingsPage } from "./bookings/ui/BookingsPage";
import { bookingApiClient } from "../entities/booking/api/bookingApi";
import { orderApiClient } from "../entities/order/api/orderApi";
import type { Booking } from "../entities/booking/model/types";
import type { Order } from "../entities/order/model/types";

vi.mock("../widgets/header/ui/Header", () => ({ Header: () => null }));
vi.mock("../widgets/footer/ui/Footer", () => ({ Footer: () => null }));

const authState = vi.hoisted(() => ({
  user: { id: 1, email: "u@x.com", firstName: "U", lastName: "S", role: "USER", travelAgentId: null } as null | object,
}));

vi.mock("../features/auth/model/AuthContext", () => ({
  useAuth: () => authState,
}));

vi.mock("../entities/booking/api/bookingApi", () => ({
  bookingApiClient: { getMyBookings: vi.fn(), cancelBooking: vi.fn() },
}));
vi.mock("../entities/order/api/orderApi", () => ({
  orderApiClient: { getMyOrders: vi.fn(), payBooking: vi.fn() },
}));

const getBookingsMock = vi.mocked(bookingApiClient.getMyBookings);
const cancelMock = vi.mocked(bookingApiClient.cancelBooking);
const getOrdersMock = vi.mocked(orderApiClient.getMyOrders);
const payMock = vi.mocked(orderApiClient.payBooking);

const mkBooking = (over: Partial<Booking>): Booking => ({
  id: 1, userId: 1, bookingType: "HOTEL", status: "RESERVED", bookingDate: null,
  holdExpiresAt: null, checkInDate: "2024-06-01", checkOutDate: "2024-06-03",
  departureDate: null, arrivalDate: null, originCity: null, destinationCity: null,
  hotelName: "Grand", roomType: "Suite", roomNumber: null, flightNumber: null,
  airline: null, taxiPickupAddress: null, taxiDestinationAddress: null,
  price: 200, currency: "USD", passengerCount: null, specialRequests: null,
  travelAgentId: null, createdAt: null, updatedAt: null, ...over,
});

const bookings: Booking[] = [
  mkBooking({ id: 1, status: "RESERVED" }),
  mkBooking({ id: 2, status: "CONFIRMED", hotelName: "Beach" }),
  mkBooking({ id: 3, status: "CANCELLED", hotelName: "Old" }),
];

const renderPage = () =>
  render(
    <MemoryRouter>
      <BookingsPage />
    </MemoryRouter>,
  );

describe("BookingsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authState.user = { id: 1, email: "u@x.com", firstName: "U", lastName: "S", role: "USER", travelAgentId: null };
    getBookingsMock.mockResolvedValue(bookings);
    getOrdersMock.mockResolvedValue([]);
    cancelMock.mockResolvedValue(mkBooking({ status: "CANCELLED" }));
    payMock.mockResolvedValue({} as Order);
  });

  it("loads bookings and renders cards", async () => {
    renderPage();
    expect(screen.getByText("Loading bookings…")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("Grand")).toBeInTheDocument());
    expect(screen.getByText("Beach")).toBeInTheDocument();
    expect(screen.getByText("Old")).toBeInTheDocument();
  });

  it("redirects admins to /admin", async () => {
    authState.user = { id: 9, email: "a@x.com", firstName: "A", lastName: "D", role: "ADMIN", travelAgentId: null };
    renderPage();
    await waitFor(() => expect(screen.queryByText("My Bookings")).not.toBeInTheDocument());
  });

  it("shows error state", async () => {
    getBookingsMock.mockRejectedValue(new Error("load fail"));
    renderPage();
    await waitFor(() => expect(screen.getByText("load fail")).toBeInTheDocument());
  });

  it("filters by status chip", async () => {
    renderPage();
    await waitFor(() => screen.getByText("Grand"));
    fireEvent.click(screen.getByRole("button", { name: "CONFIRMED" }));
    expect(screen.queryByText("Grand")).not.toBeInTheDocument();
    expect(screen.queryByText("Old")).not.toBeInTheDocument();
    expect(screen.getByText("Beach")).toBeInTheDocument();
  });

  it("shows empty-filter message", async () => {
    renderPage();
    await waitFor(() => screen.getByText("Grand"));
    fireEvent.click(screen.getByRole("button", { name: "PAID" }));
    expect(screen.getByText('No bookings with status "PAID".')).toBeInTheDocument();
    expect(screen.queryByText("Grand")).not.toBeInTheDocument();
  });

  it("pays for a reserved booking without order", async () => {
    getOrdersMock.mockResolvedValue([
      { id: 1, bookingId: 2, userId: 1, amount: 200, currency: "USD", paymentStatus: "COMPLETED", paymentMethod: "CARD", transactionId: null, paymentReference: null, paymentDate: null, failureReason: null, createdAt: null, updatedAt: null },
    ]);
    renderPage();
    await waitFor(() => screen.getByText("Grand"));
    expect(screen.getByText("Payment: COMPLETED")).toBeInTheDocument();
    const grandCard = screen.getByText("Grand").closest("article")!;
    fireEvent.click(within(grandCard).getByRole("button", { name: "Pay" }));

    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: /Pay \$200/ }));
    await waitFor(() =>
      expect(payMock).toHaveBeenCalledWith({ bookingId: 1, paymentMethod: "CARD" }),
    );
  });

  it("shows active statuses first and cancelled last in All view", async () => {
    getBookingsMock.mockResolvedValue([
      mkBooking({ id: 3, status: "CANCELLED", hotelName: "Old" }),
      mkBooking({ id: 2, status: "CONFIRMED", hotelName: "Beach" }),
      mkBooking({ id: 1, status: "RESERVED", hotelName: "Grand" }),
    ]);
    renderPage();
    await waitFor(() => screen.getByText("Grand"));
    const cards = screen.getAllByRole("article");
    expect(cards).toHaveLength(3);
    expect(cards[0]).toHaveTextContent("Grand");
    expect(cards[1]).toHaveTextContent("Beach");
    expect(cards[2]).toHaveTextContent("Old");
  });

  it("cancels a booking via confirmation modal", async () => {
    renderPage();
    await waitFor(() => screen.getByText("Grand"));
    const grandCard = screen.getByText("Grand").closest("article")!;
    fireEvent.click(within(grandCard).getByRole("button", { name: "Cancel" }));

    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Yes, cancel" }));
    await waitFor(() => expect(cancelMock).toHaveBeenCalledWith(1));
    await waitFor(() =>
      expect(getBookingsMock.mock.calls.length).toBeGreaterThanOrEqual(2),
    );
  });

  it("keeps booking when modal dismissed", async () => {
    renderPage();
    await waitFor(() => screen.getByText("Grand"));
    const grandCard = screen.getByText("Grand").closest("article")!;
    fireEvent.click(within(grandCard).getByRole("button", { name: "Cancel" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Keep booking" }));
    expect(cancelMock).not.toHaveBeenCalled();
  });

  it("shows action error when cancel fails", async () => {
    cancelMock.mockRejectedValue(new Error("cancel fail"));
    renderPage();
    await waitFor(() => screen.getByText("Grand"));
    const grandCard = screen.getByText("Grand").closest("article")!;
    fireEvent.click(within(grandCard).getByRole("button", { name: "Cancel" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Yes, cancel" }));
    expect(await within(dialog).findByText("cancel fail")).toBeInTheDocument();
  });
});
