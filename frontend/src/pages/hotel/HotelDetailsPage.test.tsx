import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { HotelDetailsPage } from "./ui/HotelDetailsPage";
import { hotelApi } from "../../entities/hotel/api/hotelApi";
import type { Hotel, Room } from "../../entities/hotel/model/types";

vi.mock("../../widgets/header/ui/Header", () => ({ Header: () => null }));
vi.mock("../../widgets/footer/ui/Footer", () => ({ Footer: () => null }));
vi.mock("../../entities/hotel/ui/HotelMap", () => ({ HotelMap: () => <div data-testid="map" /> }));
vi.mock("../../features/booking/ui/BookingModal", () => ({
  BookingModal: ({ open, room }: { open: boolean; room: Room | null }) =>
    open ? <div data-testid="booking-modal">{room?.roomType}</div> : null,
}));

const authState = vi.hoisted(() => ({
  isAuthenticated: true,
  user: { id: 1, email: "u@x.com", firstName: "U", lastName: "S", role: "USER", travelAgentId: null } as null | object,
}));

vi.mock("../../features/auth/model/AuthContext", () => ({
  useAuth: () => authState,
}));

vi.mock("../../entities/hotel/api/hotelApi", () => ({
  hotelApi: { getHotel: vi.fn(), getHotelRooms: vi.fn() },
}));

const getHotelMock = vi.mocked(hotelApi.getHotel);
const getRoomsMock = vi.mocked(hotelApi.getHotelRooms);

const hotel: Hotel = {
  id: 7, name: "Grand Hotel", address: "1 Main St", city: "Nice", country: "France",
  description: "A lovely place", rating: 4.6, starRating: 5,
  amenities: '["Pool","WiFi"]', photos: '["https://img/1.jpg","https://img/2.jpg"]',
  isActive: true, createdAt: null, updatedAt: null,
};

const room = (over: Partial<Room>): Room => ({
  id: 1, hotelId: 7, roomType: "Suite", roomNumber: "10", pricePerNight: 150,
  currency: "USD", maxOccupancy: 2, description: "Nice room", amenities: '["Bath"]',
  photos: null, isAvailable: true, onHold: false, heldByUserIds: [],
  holdExpiresAt: null, createdAt: null, updatedAt: null, ...over,
});

const rooms = [
  room({ id: 1 }),
  room({ id: 2, 
    roomType: "Standard", 
    isAvailable: false, 
    onHold: true, 
    heldByUserIds: [99], 
    holdExpiresAt: "2030-01-01T10:00:00Z" }),
  room({ id: 3, 
    roomType: "Deluxe", 
    onHold: true, 
    heldByUserIds: [1] }),
];

const renderPage = (id = "7") =>
  render(
    <MemoryRouter initialEntries={[`/hotels/${id}`]}>
      <Routes>
        <Route path="/hotels/:id" element={<HotelDetailsPage />} />
        <Route path="/login" element={<div>Login page</div>} />
      </Routes>
    </MemoryRouter>,
  );

describe("HotelDetailsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authState.isAuthenticated = true;
    authState.user = { id: 1, email: "u@x.com", firstName: "U", lastName: "S", role: "USER", travelAgentId: null };
    getHotelMock.mockResolvedValue(hotel);
    getRoomsMock.mockResolvedValue(rooms);
  });

  it("loads hotel, gallery, amenities, map and rooms", async () => {
    renderPage();
    expect(screen.getByText("Loading hotel…")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("heading", { name: "Grand Hotel" })).toBeInTheDocument());
    expect(screen.getByText("Nice, France")).toBeInTheDocument();
    expect(screen.getByText("Pool")).toBeInTheDocument();
    expect(screen.getByText("WiFi")).toBeInTheDocument();
    expect(screen.getByTestId("map")).toBeInTheDocument();
    expect(screen.getByText("Suite")).toBeInTheDocument();
    expect(screen.getByText("Standard")).toBeInTheDocument();
    expect(screen.getAllByText("Up to 2 guests").length).toBeGreaterThan(0);
    expect(screen.getByText(/Held by another user until/)).toBeInTheDocument();
    expect(getRoomsMock).toHaveBeenCalledWith(7);
  });

  it("switches gallery photo on thumbnail click", async () => {
    renderPage();
    await waitFor(() => screen.getByRole("heading", { name: "Grand Hotel" }));
    const thumbs = document.querySelectorAll(".hotel-details__thumb");
    expect(thumbs).toHaveLength(2);
    fireEvent.click(thumbs[1]);
    expect(thumbs[1].className).toContain("hotel-details__thumb--active");
  });

  it("opens booking modal for authenticated user", async () => {
    renderPage();
    await waitFor(() => screen.getByText("Suite"));
    const bookButtons = screen.getAllByRole("button", { name: "Book" });
    fireEvent.click(bookButtons[0]);
    await waitFor(() => expect(screen.getByTestId("booking-modal")).toHaveTextContent("Suite"));
  });

  it("redirects guests to login when booking", async () => {
    authState.isAuthenticated = false;
    authState.user = null;
    renderPage();
    await waitFor(() => screen.getByText("Suite"));
    const bookButtons = screen.getAllByRole("button", { name: "Book" });
    fireEvent.click(bookButtons[0]);
    await waitFor(() => expect(screen.getByText("Login page")).toBeInTheDocument());
  });

  it("hides Book button for admins", async () => {
    authState.user = { id: 9, email: "a@x.com", firstName: "A", lastName: "D", role: "ADMIN", travelAgentId: null };
    renderPage();
    await waitFor(() => screen.getByRole("heading", { name: "Grand Hotel" }));
    expect(screen.queryByRole("button", { name: "Book" })).not.toBeInTheDocument();
  });

  it("disables book for unavailable/held rooms", async () => {
    renderPage();
    await waitFor(() => screen.getByText("Standard"));
    const standardCard = screen.getByText("Standard").closest("article")!;
    expect(within(standardCard).getByRole("button", { name: "Book" })).toBeDisabled();
  });

  it("shows error for invalid id", async () => {
    renderPage("abc");
    await waitFor(() => expect(screen.getByText("Invalid hotel id")).toBeInTheDocument());
  });

  it("shows error when hotel fetch fails", async () => {
    getHotelMock.mockRejectedValue(new Error("not found"));
    renderPage();
    await waitFor(() => expect(screen.getByText("not found")).toBeInTheDocument());
  });

  it("handles rooms fetch failure", async () => {
    getRoomsMock.mockRejectedValue(new Error("rooms fail"));
    renderPage();
    await waitFor(() => screen.getByRole("heading", { name: "Grand Hotel" }));
    await waitFor(() => expect(screen.getByText("No rooms available right now.")).toBeInTheDocument());
  });
});
