import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { AdminTravelAgentsPage } from "./TravelAgentsPage";
import { userApiClient } from "../../../../entities/user/api/userApi";
import { bookingApiClient } from "../../../../entities/booking/api/bookingApi";
import { orderApiClient } from "../../../../entities/order/api/orderApi";
import type { AdminUser } from "../../../../entities/user/model/types";
import type { Booking } from "../../../../entities/booking/model/types";
import type { Order } from "../../../../entities/order/model/types";

vi.mock("../../../../entities/user/api/userApi", () => ({
  userApiClient: {
    getAllUsers: vi.fn(),
    getClientsByTravelAgent: vi.fn(),
  },
}));

vi.mock("../../../../entities/booking/api/bookingApi", () => ({
  bookingApiClient: {
    getAllBookings: vi.fn(),
  },
}));

vi.mock("../../../../entities/order/api/orderApi", () => ({
  orderApiClient: {
    getAllOrders: vi.fn(),
  },
}));

const getAllUsersMock = vi.mocked(userApiClient.getAllUsers);
const getClientsMock = vi.mocked(userApiClient.getClientsByTravelAgent);
const getAllBookingsMock = vi.mocked(bookingApiClient.getAllBookings);
const getAllOrdersMock = vi.mocked(orderApiClient.getAllOrders);

const mkUser = (over: Partial<AdminUser>): AdminUser => ({
  id: 1,
  firstName: "Agent",
  lastName: "One",
  email: "agent1@example.com",
  phone: null,
  role: "TRAVEL_AGENT",
  enabled: true,
  createdAt: "2024-01-01T00:00:00Z",
  updatedAt: null,
  travelAgentId: 10,
  ...over,
});

const users: AdminUser[] = [
  mkUser({ id: 1, firstName: "Agent", lastName: "One", email: "agent1@example.com", travelAgentId: 10 }),
  mkUser({ id: 2, firstName: "Agent", lastName: "Two", email: "agent2@example.com", travelAgentId: 20, enabled: false }),
  mkUser({ id: 3, firstName: "Plain", lastName: "User", email: "user@example.com", role: "USER", travelAgentId: null }),
];

const bookings: Booking[] = [
  {
    id: 50,
    userId: 100,
    bookingType: "HOTEL",
    status: "CONFIRMED",
    bookingDate: null,
    holdExpiresAt: null,
    checkInDate: "2024-06-01",
    checkOutDate: "2024-06-05",
    departureDate: null,
    arrivalDate: null,
    originCity: null,
    destinationCity: null,
    hotelName: "Grand",
    roomType: "Suite",
    roomNumber: null,
    flightNumber: null,
    airline: null,
    taxiPickupAddress: null,
    taxiDestinationAddress: null,
    price: 300,
    currency: "USD",
    passengerCount: null,
    specialRequests: null,
    travelAgentId: 10,
    createdAt: null,
    updatedAt: null,
  },
  {
    id: 51,
    userId: 101,
    bookingType: "FLIGHT",
    status: "CANCELLED",
    bookingDate: null,
    holdExpiresAt: null,
    checkInDate: null,
    checkOutDate: null,
    departureDate: "2024-07-01",
    arrivalDate: "2024-07-02",
    originCity: "NYC",
    destinationCity: "LON",
    hotelName: null,
    roomType: null,
    roomNumber: null,
    flightNumber: "AA100",
    airline: null,
    taxiPickupAddress: null,
    taxiDestinationAddress: null,
    price: null,
    currency: null,
    passengerCount: null,
    specialRequests: null,
    travelAgentId: 10,
    createdAt: null,
    updatedAt: null,
  },
  {
    id: 52,
    userId: 102,
    bookingType: "TAXI",
    status: "COMPLETED",
    bookingDate: null,
    holdExpiresAt: null,
    checkInDate: null,
    checkOutDate: null,
    departureDate: null,
    arrivalDate: null,
    originCity: "A",
    destinationCity: "B",
    hotelName: null,
    roomType: null,
    roomNumber: null,
    flightNumber: null,
    airline: null,
    taxiPickupAddress: null,
    taxiDestinationAddress: null,
    price: 40,
    currency: "USD",
    passengerCount: null,
    specialRequests: null,
    travelAgentId: null,
    createdAt: null,
    updatedAt: null,
  },
];

const orders: Order[] = [
  {
    id: 1,
    bookingId: 50,
    userId: 100,
    amount: 300,
    currency: "USD",
    paymentStatus: "COMPLETED",
    paymentMethod: "CARD",
    transactionId: null,
    paymentReference: null,
    paymentDate: null,
    failureReason: null,
    createdAt: null,
    updatedAt: null,
  },
];

describe("AdminTravelAgentsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getAllUsersMock.mockResolvedValue(users);
    getAllBookingsMock.mockResolvedValue(bookings);
    getAllOrdersMock.mockResolvedValue(orders);
    getClientsMock.mockResolvedValue([mkUser({ id: 200, firstName: "Client", lastName: "One", email: "client@example.com", role: "USER" })]);
  });

  it("loads agents (TRAVEL_AGENT role only) with stats", async () => {
    render(<AdminTravelAgentsPage />);
    expect(screen.getByText("Loading travel agents…")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("agent1@example.com")).toBeInTheDocument());
    expect(screen.queryByText("user@example.com")).not.toBeInTheDocument();
    expect(screen.getByText("Travel agents")).toBeInTheDocument();
    expect(screen.getByText("Agent bookings")).toBeInTheDocument();
    expect(screen.getByText("Agent revenue")).toBeInTheDocument();
  });

  it("shows error state and retries", async () => {
    getAllUsersMock.mockRejectedValueOnce(new Error("fail"));
    render(<AdminTravelAgentsPage />);
    await waitFor(() => expect(screen.getByText("Something went wrong")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => expect(screen.getByText("agent1@example.com")).toBeInTheDocument());
  });

  it("filters agents by search", async () => {
    render(<AdminTravelAgentsPage />);
    await waitFor(() => screen.getByText("agent1@example.com"));
    fireEvent.change(screen.getByPlaceholderText("Search agents by name or email…"), {
      target: { value: "agent two" },
    });
    expect(screen.queryByText("agent1@example.com")).not.toBeInTheDocument();
    expect(screen.getByText("agent2@example.com")).toBeInTheDocument();
  });

  it("opens detail modal with stats, clients and bookings", async () => {
    render(<AdminTravelAgentsPage />);
    await waitFor(() => screen.getByText("agent1@example.com"));
    const row = screen.getByText("agent1@example.com").closest("tr")!;
    fireEvent.click(within(row).getByRole("button", { name: "Details" }));

    const dialog = await screen.findByRole("dialog");
    await waitFor(() => expect(within(dialog).getByText("client@example.com")).toBeInTheDocument());
    expect(within(dialog).getByText("Agent bookings (2)")).toBeInTheDocument();
    expect(within(dialog).getByText("Grand · Suite")).toBeInTheDocument();
    expect(getClientsMock).toHaveBeenCalledWith(10);
  });

  it("shows clients error inside modal", async () => {
    getClientsMock.mockRejectedValueOnce(new Error("clients fail"));
    render(<AdminTravelAgentsPage />);
    await waitFor(() => screen.getByText("agent1@example.com"));
    const row = screen.getByText("agent1@example.com").closest("tr")!;
    fireEvent.click(within(row).getByRole("button", { name: "Details" }));
    const dialog = await screen.findByRole("dialog");
    await waitFor(() => expect(within(dialog).getByText("clients fail")).toBeInTheDocument());
  });
});
