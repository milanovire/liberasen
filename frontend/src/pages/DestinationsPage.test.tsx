import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { DestinationsPage } from "./destinations/ui/DestinationsPage";
import { hotelApi } from "../entities/hotel/api/hotelApi";
import type { Country } from "../entities/hotel/model/types";

vi.mock("../widgets/header/ui/Header", () => ({ Header: () => null }));
vi.mock("../widgets/footer/ui/Footer", () => ({ Footer: () => null }));

vi.mock("../entities/hotel/api/hotelApi", () => ({
  hotelApi: { getCountries: vi.fn() },
}));

const getCountriesMock = vi.mocked(hotelApi.getCountries);

const country = (over: Partial<Country>): Country => ({
  country: "France", city: "Paris", averageRating: 4.5, hotelCount: 2,
  image: null, description: "Nice place", ...over,
});

const renderPage = () =>
  render(
    <MemoryRouter>
      <DestinationsPage />
    </MemoryRouter>,
  );

describe("DestinationsPage", () => {
  beforeEach(() => vi.clearAllMocks());

  it("loads and renders countries", async () => {
    getCountriesMock.mockResolvedValue([country({}), country({ country: "Spain", city: null, hotelCount: 1 })]);
    renderPage();
    expect(screen.getByText("Loading destinations…")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("France")).toBeInTheDocument());
    expect(screen.getByText("Spain")).toBeInTheDocument();
    expect(screen.getByText("1 hotel")).toBeInTheDocument();
  });

  it("shows empty state", async () => {
    getCountriesMock.mockResolvedValue([]);
    renderPage();
    await waitFor(() => expect(screen.getByText("No destinations yet")).toBeInTheDocument());
  });

  it("shows error state", async () => {
    getCountriesMock.mockRejectedValue(new Error("fail"));
    renderPage();
    await waitFor(() => expect(screen.getByText("fail")).toBeInTheDocument());
  });
});
