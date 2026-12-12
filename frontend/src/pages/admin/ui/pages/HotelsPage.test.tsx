import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { AdminHotelsPage } from "./HotelsPage";
import { hotelApi } from "../../../../entities/hotel/api/hotelApi";
import type { Hotel, Room } from "../../../../entities/hotel/model/types";
import type { Page } from "../../../../shared/api/types";

vi.mock("../../../../entities/hotel/api/hotelApi", () => ({
  hotelApi: {
    getAllHotelsAdmin: vi.fn(),
    searchHotelsByName: vi.fn(),
    getAllHotelRoomsAdmin: vi.fn(),
  },
}));

const getAllMock = vi.mocked(hotelApi.getAllHotelsAdmin);
const searchMock = vi.mocked(hotelApi.searchHotelsByName);
const roomsMock = vi.mocked(hotelApi.getAllHotelRoomsAdmin);

const mkHotel = (over: Partial<Hotel>): Hotel => ({
  id: 1,
  name: "Hotel California",
  address: "1 Main St",
  city: "LA",
  country: "US",
  description: null,
  rating: 4.5,
  starRating: 4,
  amenities: null,
  photos: null,
  isActive: true,
  createdAt: null,
  updatedAt: null,
  ...over,
});

const hotels = [mkHotel({ id: 1 }), mkHotel({ id: 2, name: "Beach Resort", city: "Miami", country: "US", starRating: null, rating: null, isActive: false })];

const pageOf = (content: Hotel[]): Page<Hotel> => ({
  content,
  totalElements: content.length,
  totalPages: 2,
  number: 0,
  size: 10,
});

const mkRoom = (over: Partial<Room>): Room => ({
  id: 10,
  hotelId: 1,
  roomType: "Deluxe",
  roomNumber: "101",
  pricePerNight: 100,
  currency: "USD",
  maxOccupancy: 2,
  description: null,
  amenities: null,
  photos: null,
  isAvailable: true,
  onHold: false,
  createdAt: null,
  updatedAt: null,
  ...over,
});

const renderPage = (initial = "/admin/hotels") =>
  render(
    <MemoryRouter initialEntries={[initial]}>
      <AdminHotelsPage />
    </MemoryRouter>,
  );

describe("AdminHotelsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getAllMock.mockResolvedValue(pageOf(hotels));
    searchMock.mockResolvedValue(hotels);
    roomsMock.mockResolvedValue([mkRoom({}), mkRoom({ id: 11, roomNumber: "102", isAvailable: false, onHold: true })]);
  });

  it("loads hotels and renders table", async () => {
    renderPage();
    expect(screen.getByText("Loading hotels…")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("Hotel California")).toBeInTheDocument());
    expect(screen.getByText("Beach Resort")).toBeInTheDocument();
    expect(screen.getByText("Page 1 of 2 · 2 hotels")).toBeInTheDocument();
  });

  it("shows error state and retries", async () => {
    getAllMock.mockRejectedValueOnce(new Error("fail"));
    renderPage();
    await waitFor(() => expect(screen.getByText("Something went wrong")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => expect(screen.getByText("Hotel California")).toBeInTheDocument());
  });

  it("filters hotels by name via toolbar search", async () => {
    renderPage();
    await waitFor(() => screen.getByText("Hotel California"));
    fireEvent.change(screen.getByPlaceholderText("Filter hotels by name on this page…"), {
      target: { value: "beach" },
    });
    expect(screen.queryByText("Hotel California")).not.toBeInTheDocument();
    expect(screen.getByText("Beach Resort")).toBeInTheDocument();
  });

  it("uses q search param to search by name", async () => {
    renderPage("/admin/hotels?q=beach");
    await waitFor(() => expect(searchMock).toHaveBeenCalledWith("beach"));
    await waitFor(() => expect(screen.getByText("Beach Resort")).toBeInTheDocument());
    expect(getAllMock).not.toHaveBeenCalled();
  });

  it("paginates next/prev", async () => {
    renderPage();
    await waitFor(() => screen.getByText("Hotel California"));
    fireEvent.click(screen.getByRole("button", { name: "Next →" }));
    await waitFor(() => expect(getAllMock).toHaveBeenCalledWith({ page: 1, size: 10 }));
    fireEvent.click(screen.getByRole("button", { name: "← Prev" }));
    await waitFor(() => expect(getAllMock).toHaveBeenCalledWith({ page: 0, size: 10 }));
  });

  it("opens rooms modal and renders rooms", async () => {
    renderPage();
    await waitFor(() => screen.getByText("Hotel California"));
    const row = screen.getByText("Hotel California").closest("tr")!;
    fireEvent.click(within(row).getByRole("button", { name: "Rooms" }));

    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(/Rooms — Hotel California/)).toBeInTheDocument();
    await waitFor(() => expect(within(dialog).getByText("101")).toBeInTheDocument());
    expect(within(dialog).getByText("Unavailable")).toBeInTheDocument();
    expect(within(dialog).getByText("On hold")).toBeInTheDocument();
    expect(roomsMock).toHaveBeenCalledWith(1);
  });

  it("handles rooms load failure gracefully", async () => {
    roomsMock.mockRejectedValueOnce(new Error("rooms fail"));
    renderPage();
    await waitFor(() => screen.getByText("Hotel California"));
    const row = screen.getByText("Hotel California").closest("tr")!;
    fireEvent.click(within(row).getByRole("button", { name: "Rooms" }));
    const dialog = await screen.findByRole("dialog");
    await waitFor(() => expect(within(dialog).getByText("No rooms")).toBeInTheDocument());
  });
});
