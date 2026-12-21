import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { HotelsPage } from "./hotels/ui/HotelsPage";
import { hotelApi } from "../entities/hotel/api/hotelApi";
import type { Hotel } from "../entities/hotel/model/types";

vi.mock("../widgets/header/ui/Header", () => ({ Header: () => null }));
vi.mock("../widgets/footer/ui/Footer", () => ({ Footer: () => null }));

vi.mock("../entities/hotel/api/hotelApi", () => ({
  hotelApi: {
    getHotels: vi.fn(),
    getCountries: vi.fn(),
    getAllHotels: vi.fn(),
    searchHotels: vi.fn(),
    getHotel: vi.fn(),
    getHotelRooms: vi.fn(),
  },
}));

vi.mock("../entities/hotel/model/useHotelPrices", () => ({
  useHotelPrices: () => ({}),
}));

const getHotelsMock = vi.mocked(hotelApi.getHotels);
const getCountriesMock = vi.mocked(hotelApi.getCountries);
const getAllMock = vi.mocked(hotelApi.getAllHotels);
const searchMock = vi.mocked(hotelApi.searchHotels);
const getHotelMock = vi.mocked(hotelApi.getHotel);
const getRoomsMock = vi.mocked(hotelApi.getHotelRooms);

const mkHotel = (over: Partial<Hotel>): Hotel => ({
  id: 1, name: "Seaside", address: null, city: "Nice", country: "France",
  description: null, rating: 4.5, starRating: 4, amenities: null, photos: null,
  isActive: true, createdAt: null, updatedAt: null, ...over,
});

const hotels = [mkHotel({ id: 1 }), mkHotel({ id: 2, name: "Mountain", city: "Chamonix", country: "France", starRating: 5, rating: 4.9 })];

const pageOf = (content: Hotel[], totalPages = 1) => ({
  content, totalElements: content.length, totalPages, number: 0, size: 12,
});

const renderPage = (route = "/hotels") =>
  render(
    <MemoryRouter initialEntries={[route]}>
      <HotelsPage />
    </MemoryRouter>,
  );

describe("HotelsPage (public)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getHotelsMock.mockResolvedValue(pageOf(hotels));
    getCountriesMock.mockResolvedValue([
      { country: "France", 
        city: null, 
        averageRating: null, 
        hotelCount: null, 
        image: null, 
        description: null 
      },
      { country: "Spain", 
        city: null, 
        averageRating: null, 
        hotelCount: null, 
        image: null, 
        description: null },
    ]);
    getAllMock.mockResolvedValue(hotels);
    getRoomsMock.mockResolvedValue([]);
  });

  it("loads paginated hotels and countries", async () => {
    renderPage();
    expect(screen.getByText("Loading hotels…")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("Seaside")).toBeInTheDocument());
    expect(screen.getByText("2 hotels")).toBeInTheDocument();
    expect(getHotelsMock).toHaveBeenCalledWith({ page: 0, size: 12, sort: "rating,desc" });
    await waitFor(() => expect(screen.getByRole("button", { name: "France" })).toBeInTheDocument());
  });

  it("shows error state", async () => {
    getHotelsMock.mockRejectedValue(new Error("hotels fail"));
    renderPage();
    await waitFor(() => expect(screen.getByText("hotels fail")).toBeInTheDocument());
  });

  it("shows empty state with clear filters action", async () => {
    getHotelsMock.mockResolvedValue(pageOf([]));
    getAllMock.mockResolvedValue([]);
    renderPage("/hotels?country=France");
    await waitFor(() => expect(screen.getByText("No hotels found")).toBeInTheDocument());
    expect(screen.getByRole("button", { name: "Clear" })).toBeInTheDocument();
  });

  it("filters client-side in country mode", async () => {
    getAllMock.mockResolvedValue([
      ...hotels,
      mkHotel({ id: 3, name: "Tapas", city: "Madrid", country: "Spain", isActive: true }),
      mkHotel({ id: 4, name: "Hidden", country: "France", isActive: false }),
    ]);
    renderPage("/hotels?country=France");
    await waitFor(() => expect(screen.getByText("Seaside")).toBeInTheDocument());
    expect(screen.getByText("Mountain")).toBeInTheDocument();
    expect(screen.queryByText("Tapas")).not.toBeInTheDocument();
    expect(screen.queryByText("Hidden")).not.toBeInTheDocument();
    expect(screen.getByText("Hotels in France")).toBeInTheDocument();
    expect(screen.getByText("2 hotels")).toBeInTheDocument();
  });

  it("star filter and search in filtered mode", async () => {
    getAllMock.mockResolvedValue(hotels);
    renderPage("/hotels?country=France");
    await waitFor(() => screen.getByText("Seaside"));

    fireEvent.change(screen.getByLabelText("Filter by star rating"), { target: { value: "5" } });
    await waitFor(() => expect(screen.queryByText("Seaside")).not.toBeInTheDocument());
    expect(screen.getByText("Mountain")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Filter by star rating"), { target: { value: "" } });
    fireEvent.change(screen.getByPlaceholderText("Search by name, city or country…"), {
      target: { value: "seaside" },
    });
    await waitFor(() => expect(screen.queryByText("Mountain")).not.toBeInTheDocument());
    await waitFor(() => expect(screen.getByText(/matching/)).toBeInTheDocument(), { timeout: 2000 });
  });

  it("searches via API with debounce and enriches results", async () => {
    searchMock.mockResolvedValue({
      content: [
        { id: "hotel:1", score: 1, fields: { name: "Seaside", isActive: "true" } },
        { id: "hotel:2", score: 1, fields: { name: "Inactive", isActive: "false" } },
        { id: "other:3", score: 1, fields: { name: "X" } },
      ],
      totalElements: 3,
      totalPages: 1,
      number: 0,
      size: 12,
    });
    getHotelMock.mockResolvedValue(mkHotel({ id: 1 }));
    renderPage();
    await waitFor(() => screen.getByText("Seaside"));

    fireEvent.change(screen.getByPlaceholderText("Search by name, city or country…"), {
      target: { value: "sea" },
    });
    await waitFor(() => expect(searchMock).toHaveBeenCalledWith({ q: "sea", page: 0, size: 12 }), { timeout: 2000 });
    await waitFor(() => expect(getHotelMock).toHaveBeenCalledWith(1));
    expect(screen.getByText(/matching “sea”/)).toBeInTheDocument();
  });

  it("paginates", async () => {
    getHotelsMock.mockImplementation(() =>
      Promise.resolve(pageOf(hotels, 3)),
    );
    renderPage();
    await waitFor(() => screen.getByText("Seaside"));
    expect(screen.getByText("Page 1 of 3")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next →" }));
    await waitFor(() => expect(getHotelsMock).toHaveBeenCalledWith({ page: 1, size: 12, sort: "rating,desc" }));
    fireEvent.click(screen.getByRole("button", { name: "← Prev" }));
    await waitFor(() => expect(getHotelsMock).toHaveBeenCalledWith({ page: 0, size: 12, sort: "rating,desc" }));
  });

  it("clear filters resets state", async () => {
    getAllMock.mockResolvedValue(hotels);
    renderPage("/hotels?country=France");
    await waitFor(() => screen.getByText("Seaside"));
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    await waitFor(() => expect(getHotelsMock).toHaveBeenCalled());
  });
});
