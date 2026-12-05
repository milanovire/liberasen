import { API_URLS } from "../../../shared/config/env";
import { createApiClient } from "../../../shared/api/http";
import type { Country, Hotel, Room } from "../model/types";

const bookingApi = createApiClient(API_URLS.booking);

export const hotelApi = {
  getHotels: () => bookingApi.get<Hotel[]>("/api/hotels/public").then((r) => r.data),

  getHotel: (id: number) =>
    bookingApi.get<Hotel>(`/api/hotels/public/${id}`).then((r) => r.data),

  getCountries: () =>
    bookingApi.get<Country[]>("/api/hotels/public/countries").then((r) => r.data),

  getHotelRooms: (hotelId: number) =>
    bookingApi.get<Room[]>(`/api/hotels/public/${hotelId}/rooms`).then((r) => r.data),

  searchHotelsByCity: (city: string) =>
    bookingApi
      .get<Hotel[]>(`/api/hotels/public/search/city/${encodeURIComponent(city)}`)
      .then((r) => r.data),

  searchHotelsByCountry: (country: string) =>
    bookingApi
      .get<Hotel[]>(`/api/hotels/public/search/country/${encodeURIComponent(country)}`)
      .then((r) => r.data),
};
