import { API_URLS } from "../../../shared/config/env";
import { createApiClient } from "../../../shared/api/http";
import type { Page } from "../../../shared/api/types";
import type { Country, Hotel, HotelPayload, HotelSearchResult, Room, RoomPayload } from "../model/types";

const bookingApi = createApiClient(API_URLS.booking);

export interface HotelListParams {
  page?: number;
  size?: number;
  sort?: string;
}

export const hotelApi = {
  getHotels: (params: HotelListParams = {}) =>
    bookingApi.get<Page<Hotel>>("/api/hotels/public", { params }).then((r) => r.data),

  getAllHotels: async (): Promise<Hotel[]> => {
    const first = await hotelApi.getHotels({ page: 0, size: 100 });
    if (first.totalPages <= 1) {
      return first.content;
    }
    const rest = await Promise.all(
      Array.from({ length: first.totalPages - 1 }, (_, i) =>
        hotelApi.getHotels({ page: i + 1, size: 100 }),
      ),
    );
    return [first.content, ...rest.map((p) => p.content)].flat();
  },

  searchHotels: (params: { q: string; page?: number; size?: number }) =>
    bookingApi
      .get<Page<HotelSearchResult>>("/api/search", { params })
      .then((r) => r.data),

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

  searchHotelsByName: (name: string) =>
    bookingApi
      .get<Hotel[]>(`/api/hotels/search/name/${encodeURIComponent(name)}`)
      .then((r) => r.data),

  getAllHotelsAdmin: (params: HotelListParams = {}) =>
    bookingApi.get<Page<Hotel>>("/api/hotels/admin/all", { params }).then((r) => r.data),

  createHotel: (payload: HotelPayload) =>
    bookingApi.post<Hotel>("/api/hotels/admin", payload).then((r) => r.data),

  updateHotel: (id: number, payload: HotelPayload) =>
    bookingApi.put<Hotel>(`/api/hotels/admin/${id}`, payload).then((r) => r.data),

  deleteHotel: (id: number) =>
    bookingApi.delete(`/api/hotels/admin/${id}`).then((r) => r.data),

  getAllHotelRoomsAdmin: (hotelId: number) =>
    bookingApi.get<Room[]>(`/api/hotels/admin/${hotelId}/rooms/all`).then((r) => r.data),

  createRoom: (payload: RoomPayload) =>
    bookingApi.post<Room>("/api/hotels/admin/rooms", payload).then((r) => r.data),

  updateRoom: (id: number, payload: RoomPayload) =>
    bookingApi.put<Room>(`/api/hotels/admin/rooms/${id}`, payload).then((r) => r.data),

  deleteRoom: (id: number) =>
    bookingApi.delete(`/api/hotels/admin/rooms/${id}`).then((r) => r.data),
};
