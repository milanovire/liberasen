import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { BookingCard } from "./booking/ui/BookingCard";
import type { Booking } from "./booking/model/types";
import { HotelCard, HotelImage } from "./hotel/ui/HotelCard";
import { CountryCard } from "./hotel/ui/CountryCard";
import type { Hotel, Country } from "./hotel/model/types";
import { useHotelPrices } from "./hotel/model/useHotelPrices";
import { hotelApi } from "./hotel/api/hotelApi";
import { HotelMap } from "./hotel/ui/HotelMap";
import { geocodeAddress } from "../shared/lib/geocode";
import type { Room } from "./hotel/model/types";

vi.mock("./hotel/api/hotelApi", () => ({
  hotelApi: { getHotelRooms: vi.fn() },
}));

vi.mock("../shared/lib/geocode", () => ({
  geocodeAddress: vi.fn(),
}));

vi.mock("leaflet", () => {
  const marker = { setLatLng: vi.fn(), setPopupContent: vi.fn() };
  return {
    default: {
      divIcon: vi.fn(() => ({})),
      map: vi.fn(() => ({
        setView: vi.fn(),
        invalidateSize: vi.fn(),
        remove: vi.fn(),
      })),
      tileLayer: vi.fn(() => ({ addTo: vi.fn() })),
      marker: vi.fn(() => ({
        addTo: vi.fn().mockReturnThis(),
        bindPopup: vi.fn().mockReturnThis(),
        setLatLng: marker.setLatLng,
        setPopupContent: marker.setPopupContent,
      })),
    },
  };
});

const getRoomsMock = vi.mocked(hotelApi.getHotelRooms);
const geocodeMock = vi.mocked(geocodeAddress);

const mkBooking = (over: Partial<Booking>): Booking => ({
  id: 1,
  userId: 1,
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
  hotelName: "Grand Hotel",
  roomType: "Suite",
  roomNumber: "12",
  flightNumber: null,
  airline: null,
  taxiPickupAddress: null,
  taxiDestinationAddress: null,
  price: 500,
  currency: "USD",
  passengerCount: null,
  specialRequests: null,
  travelAgentId: null,
  createdAt: null,
  updatedAt: null,
  ...over,
});

const mkHotel = (over: Partial<Hotel> = {}): Hotel => ({
  id: 1,
  name: "Seaside",
  address: "1 Beach Rd",
  city: "Nice",
  country: "France",
  description: null,
  rating: 4.2,
  starRating: 4,
  amenities: null,
  photos: '["https://img/1.jpg"]',
  isActive: true,
  createdAt: null,
  updatedAt: null,
  ...over,
});

describe("BookingCard", () => {
  it("renders hotel booking details", () => {
    render(<BookingCard booking={mkBooking({})} actions={<button>Cancel</button>} />);
    expect(screen.getByText("Hotel")).toBeInTheDocument();
    expect(screen.getByText("CONFIRMED")).toBeInTheDocument();
    expect(screen.getByText("Grand Hotel")).toBeInTheDocument();
    expect(screen.getByText(/Suite · Room 12/)).toBeInTheDocument();
    expect(screen.getByText("#1")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
  });

  it("renders flight and taxi variants", () => {
    const { rerender } = render(
      <BookingCard
        booking={mkBooking({
          bookingType: "FLIGHT",
          hotelName: null,
          airline: "AF",
          flightNumber: "123",
          originCity: "CDG",
          destinationCity: "JFK",
          departureDate: "2024-07-01",
          arrivalDate: "2024-07-02",
          checkInDate: null,
          checkOutDate: null,
        })}
      />,
    );
    expect(screen.getByText("AF 123")).toBeInTheDocument();
    expect(screen.getByText(/CDG → JFK/)).toBeInTheDocument();

    rerender(
      <BookingCard
        booking={mkBooking({
          bookingType: "TAXI",
          hotelName: null,
          taxiPickupAddress: "A st",
          taxiDestinationAddress: "B ave",
          bookingDate: "2024-08-01",
          checkInDate: null,
          checkOutDate: null,
        })}
      />,
    );
    expect(screen.getByText("Taxi booking")).toBeInTheDocument();
    expect(screen.getByText(/A st → B ave/)).toBeInTheDocument();
  });

  it("renders fallbacks for missing fields", () => {
    render(
      <BookingCard
        booking={mkBooking({
          hotelName: null,
          roomType: null,
          roomNumber: null,
          checkInDate: null,
          checkOutDate: null,
          status: "RESERVED",
        })}
      />,
    );
    expect(screen.getByText("Hotel booking")).toBeInTheDocument();
    expect(screen.queryByText(/Room/)).toBeNull();
  });
});

describe("HotelImage / HotelCard", () => {
  it("HotelImage renders img from photos json and falls back on error", () => {
    const { container } = render(<HotelImage photos='["https://x/1.jpg"]' alt="Hotel" />);
    const img = container.querySelector("img")!;
    expect(img.getAttribute("src")).toBe("https://x/1.jpg");
    fireEvent.error(img);
    expect(container.querySelector(".hotel-image--fallback")).not.toBeNull();
  });

  it("HotelImage shows fallback when no photos", () => {
    const { container } = render(<HotelImage photos={null} alt="NoPhoto" />);
    expect(container.querySelector(".hotel-image--fallback")).toHaveTextContent("N");
  });

  it("HotelCard renders name, location, price and link", () => {
    render(
      <MemoryRouter>
        <HotelCard hotel={mkHotel()} minPrice={120} currency="EUR" />
      </MemoryRouter>,
    );
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "/hotels/1");
    expect(screen.getByText("Seaside")).toBeInTheDocument();
    expect(screen.getByText("Nice, France")).toBeInTheDocument();
    expect(screen.getByText("★★★★")).toBeInTheDocument();
    expect(screen.getByText("View →")).toBeInTheDocument();
  });

  it("HotelCard shows fallbacks", () => {
    render(
      <MemoryRouter>
        <HotelCard hotel={mkHotel({ city: null, country: null, rating: null, starRating: null, photos: "bad json" })} />
      </MemoryRouter>,
    );
    expect(screen.getByText("Location unavailable")).toBeInTheDocument();
    expect(screen.getByText("View rates")).toBeInTheDocument();
    expect(screen.getByText("New")).toBeInTheDocument();
  });
});

describe("CountryCard", () => {
  const country: Country = {
    country: "France",
    city: "Paris",
    averageRating: 4.5,
    hotelCount: 1,
    image: null,
    description: "Desc",
  };

  it("renders with image fallback and singular hotel count", () => {
    render(
      <MemoryRouter>
        <CountryCard country={country} />
      </MemoryRouter>,
    );
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "/hotels?country=France");
    expect(screen.getByText("France")).toBeInTheDocument();
    expect(screen.getByText("1 hotel")).toBeInTheDocument();
    expect(screen.getByText("Desc")).toBeInTheDocument();
    expect(screen.getByText("F")).toBeInTheDocument(); 
  });

  it("renders image and plural count", () => {
    render(
      <MemoryRouter>
        <CountryCard country={{ ...country, image: "https://img/c.jpg", hotelCount: 5, city: null, description: null, averageRating: null }} />
      </MemoryRouter>,
    );
    expect(document.querySelector("img.country-card__image")).not.toBeNull();
    expect(screen.getByText("5 hotels")).toBeInTheDocument();
    expect(screen.getByText("New")).toBeInTheDocument();
  });
});

describe("useHotelPrices", () => {
  const Probe = ({ hotels }: { hotels: Hotel[] }) => {
    const prices = useHotelPrices(hotels);
    return <div data-testid="prices">{JSON.stringify(prices)}</div>;
  };

  beforeEach(() => {
    getRoomsMock.mockReset();
  });

  const room = (over: Partial<Room>): Room => ({
    id: 1,
    hotelId: 1,
    roomType: null,
    roomNumber: null,
    pricePerNight: 100,
    currency: "USD",
    maxOccupancy: null,
    description: null,
    amenities: null,
    photos: null,
    isAvailable: true,
    createdAt: null,
    updatedAt: null,
    ...over,
  });

  it("returns empty object for no hotels", () => {
    render(<Probe hotels={[]} />);
    expect(screen.getByTestId("prices")).toHaveTextContent("{}");
    expect(getRoomsMock).not.toHaveBeenCalled();
  });

  it("computes min price from available rooms", async () => {
    getRoomsMock.mockResolvedValue([
      room({ id: 1, pricePerNight: 200, isAvailable: true }),
      room({ id: 2, pricePerNight: 80, isAvailable: true, currency: "EUR" }),
      room({ id: 3, pricePerNight: 10, isAvailable: false }),
      room({ id: 4, pricePerNight: null }),
    ]);
    render(<Probe hotels={[mkHotel({ id: 1 })]} />);
    await waitFor(() =>
      expect(screen.getByTestId("prices")).toHaveTextContent('"minPrice":80'),
    );
    expect(screen.getByTestId("prices")).toHaveTextContent('"currency":"EUR"');
  });

  it("handles fetch errors and empty rooms", async () => {
    getRoomsMock.mockRejectedValueOnce(new Error("x")).mockResolvedValueOnce([]);
    render(<Probe hotels={[mkHotel({ id: 1 }), mkHotel({ id: 2 })]} />);
    await waitFor(() =>
      expect(screen.getByTestId("prices")).toHaveTextContent('"2":{"minPrice":null,"currency":null}'),
    );
    expect(screen.getByTestId("prices")).toHaveTextContent('"1":{"minPrice":null,"currency":null}');
  });
});

describe("HotelMap", () => {
  beforeEach(() => {
    geocodeMock.mockReset();
  });

  it("shows locating then renders map on success", async () => {
    geocodeMock.mockResolvedValue({ lat: 1, lon: 2, displayName: "Somewhere" });
    render(<HotelMap hotel={mkHotel()} />);
    expect(screen.getByText("Locating…")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText("Locating…")).not.toBeInTheDocument());
    expect(geocodeMock).toHaveBeenCalledWith("1 Beach Rd, Nice, France");
  });

  it("shows unavailable message on geocode failure", async () => {
    geocodeMock.mockResolvedValue(null);
    render(<HotelMap hotel={mkHotel({ address: null, city: null, country: null })} />);
    await waitFor(() =>
      expect(screen.getByText("Location unavailable.")).toBeInTheDocument(),
    );
  });
});
