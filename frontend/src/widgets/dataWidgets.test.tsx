import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { HotelsSection } from "./hotels/ui/HotelsSection";
import { DestinationsCarousel } from "./destinations/ui/DestinationsCarousel";
import { hotelApi } from "../entities/hotel/api/hotelApi";
import type { Hotel, Country, Room } from "../entities/hotel/model/types";

vi.mock("../entities/hotel/api/hotelApi", () => ({
  hotelApi: {
    getAllHotels: vi.fn(),
    getCountries: vi.fn(),
    getHotelRooms: vi.fn(),
  },
}));

const getAllMock = vi.mocked(hotelApi.getAllHotels);
const getCountriesMock = vi.mocked(hotelApi.getCountries);
const getRoomsMock = vi.mocked(hotelApi.getHotelRooms);

const mkHotel = (over: Partial<Hotel>): Hotel => ({
  id: 1, name: "H", address: null, city: "C", country: "FR", description: null,
  rating: 4, starRating: 4, amenities: null, photos: null, isActive: true,
  createdAt: null, updatedAt: null, ...over,
});

const room = (over: Partial<Room>): Room => ({
  id: 1, hotelId: 1, roomType: null, roomNumber: null, pricePerNight: 50,
  currency: "USD", maxOccupancy: null, description: null, amenities: null,
  photos: null, isAvailable: true, createdAt: null, updatedAt: null, ...over,
});

const withRouter = (ui: React.ReactElement) => render(<MemoryRouter>{ui}</MemoryRouter>);

describe("HotelsSection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getRoomsMock.mockResolvedValue([room({})]);
  });

  it("loads top rated active hotels sorted by rating", async () => {
    getAllMock.mockResolvedValue([
      mkHotel({ id: 1, name: "Low", rating: 3 }),
      mkHotel({ id: 2, name: "High", rating: 5 }),
      mkHotel({ id: 3, name: "Inactive", rating: 5, isActive: false }),
      mkHotel({ id: 4, name: "Mid", rating: 4 }),
    ]);
    const { container } = withRouter(<HotelsSection />);
    expect(screen.getByText("Loading hotels…")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("High")).toBeInTheDocument());
    const cards = container.querySelectorAll(".hotels-section__grid .hotel-card");
    expect(cards[0].textContent).toContain("High");
    expect(cards[1].textContent).toContain("Mid");
    expect(screen.queryByText("Inactive")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /View All Hotels/ })).toHaveAttribute("href", "/hotels");
  });

  it("shows empty state when no hotels", async () => {
    getAllMock.mockResolvedValue([]);
    withRouter(<HotelsSection />);
    await waitFor(() => expect(screen.getByText("No hotels yet")).toBeInTheDocument());
  });

  it("shows error state", async () => {
    getAllMock.mockRejectedValue(new Error("api down"));
    withRouter(<HotelsSection />);
    await waitFor(() => expect(screen.getByText("api down")).toBeInTheDocument());
  });
});

describe("DestinationsCarousel", () => {
  beforeEach(() => vi.clearAllMocks());

  const country = (over: Partial<Country>): Country => ({
    country: "France", city: "Paris", averageRating: 4, hotelCount: 3,
    image: null, description: null, ...over,
  });

  it("shows spinner while loading then renders duplicated track", async () => {
    getCountriesMock.mockResolvedValue([country({}), country({ country: "Spain", city: null })]);
    withRouter(<DestinationsCarousel />);
    expect(screen.getByRole("status")).toBeInTheDocument();
    await waitFor(() => expect(screen.getAllByText("France")).toHaveLength(2));
    expect(screen.getAllByText("France")).toHaveLength(2);
    expect(screen.getByRole("link", { name: /View All/ })).toHaveAttribute("href", "/destinations");
  });

  it("shows empty state", async () => {
    getCountriesMock.mockResolvedValue([]);
    withRouter(<DestinationsCarousel />);
    await waitFor(() => expect(screen.getByText("No destinations yet")).toBeInTheDocument());
  });

  it("shows error state", async () => {
    getCountriesMock.mockRejectedValue(new Error("countries fail"));
    withRouter(<DestinationsCarousel />);
    await waitFor(() => expect(screen.getByText("countries fail")).toBeInTheDocument());
  });
});
