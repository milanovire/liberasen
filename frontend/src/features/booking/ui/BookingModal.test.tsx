import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { BookingModal } from "./BookingModal";
import { bookingApiClient } from "../../../entities/booking/api/bookingApi";
import type { Hotel, Room } from "../../../entities/hotel/model/types";
import type { Booking } from "../../../entities/booking/model/types";

vi.mock("../../../entities/booking/api/bookingApi", () => ({
  bookingApiClient: { createBooking: vi.fn() },
}));

vi.mock("../../../entities/hotel/ui/HotelMap", () => ({
  HotelMap: () => <div data-testid="hotel-map" />,
}));

const createMock = vi.mocked(bookingApiClient.createBooking);

const hotel: Hotel = {
  id: 1, name: "Grand", address: null, city: "Nice", country: "FR", description: null,
  rating: null, starRating: null, amenities: null, photos: null, isActive: true,
  createdAt: null, updatedAt: null,
};

const room: Room = {
  id: 10, hotelId: 1, roomType: "Suite", roomNumber: "5", pricePerNight: 100,
  currency: "USD", maxOccupancy: 2, description: null, amenities: null, photos: null,
  isAvailable: true, createdAt: null, updatedAt: null,
};

const booking: Booking = {
  id: 42, userId: 1, bookingType: "HOTEL", status: "RESERVED", bookingDate: null,
  holdExpiresAt: "2030-01-01T15:00:00Z", checkInDate: null, checkOutDate: null,
  departureDate: null, arrivalDate: null, originCity: null, destinationCity: null,
  hotelName: "Grand", roomType: "Suite", roomNumber: "5", flightNumber: null,
  airline: null, taxiPickupAddress: null, taxiDestinationAddress: null,
  price: 200, currency: "USD", passengerCount: 1, specialRequests: null,
  travelAgentId: null, createdAt: null, updatedAt: null,
};

const renderModal = (open = true) =>
  render(<BookingModal open={open} onClose={() => {}} hotel={hotel} room={room} />);

describe("BookingModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    createMock.mockResolvedValue(booking);
  });

  it("renders nothing visible when closed", () => {
    const { container } = render(
      <BookingModal open={false} onClose={() => {}} hotel={hotel} room={room} />,
    );
    expect(container.innerHTML).toBe("");
  });

  it("shows spinner when hotel/room missing", () => {
    render(<BookingModal open onClose={() => {}} hotel={null} room={null} />);
    expect(screen.getByRole("status")).toBeInTheDocument();
  });

  it("renders form with summary, map and price", () => {
    renderModal();
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("Grand")).toBeInTheDocument();
    expect(within(dialog).getByText(/Suite · Room 5/)).toBeInTheDocument();
    expect(within(dialog).getByTestId("hotel-map")).toBeInTheDocument();
    expect(within(dialog).getByLabelText("Check-in")).toBeInTheDocument();
    expect(within(dialog).getByLabelText("Guests")).toBeInTheDocument();
  });

  it("submits booking and shows result", async () => {
    renderModal();
    const dialog = screen.getByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("Special requests (optional)"), {
      target: { value: "Late arrival" },
    });
    fireEvent.change(within(dialog).getByLabelText("Guests"), { target: { value: "2" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Reserve" }));

    await waitFor(() => expect(createMock).toHaveBeenCalled());
    const payload = createMock.mock.calls[0][0];
    expect(payload.bookingType).toBe("HOTEL");
    expect(payload.hotelName).toBe("Grand");
    expect(payload.passengerCount).toBe(2);
    expect(payload.specialRequests).toBe("Late arrival");

    await waitFor(() => expect(screen.getByText("Booking Reserved")).toBeInTheDocument());
    expect(screen.getByText("#42")).toBeInTheDocument();
    expect(screen.getByText("RESERVED")).toBeInTheDocument();
  });

  it("disables reserve when checkout is before checkin", async () => {
    renderModal();
    const dialog = screen.getByRole("dialog");
    const checkIn = within(dialog).getByLabelText("Check-in");
    const checkOut = within(dialog).getByLabelText("Check-out");
    fireEvent.change(checkIn, { target: { value: "2030-01-10T14:00" } });
    fireEvent.change(checkOut, { target: { value: "2030-01-05T11:00" } });
    expect(within(dialog).getByRole("button", { name: "Reserve" })).toBeDisabled();
    expect(createMock).not.toHaveBeenCalled();
  });

  it("shows API error on submit failure", async () => {
    createMock.mockRejectedValue(new Error("hold failed"));
    renderModal();
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Reserve" }));
    expect(await within(dialog).findByText("hold failed")).toBeInTheDocument();
  });

  it("cancel button closes modal", () => {
    const onClose = vi.fn();
    render(<BookingModal open onClose={onClose} hotel={hotel} room={room} />);
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenCalled();
  });
});
