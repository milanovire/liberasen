import { API_URLS } from "../../../shared/config/env";
import { createApiClient } from "../../../shared/api/http";
import type { Page } from "../../../shared/api/types";
import type {
  Country,
  Hotel,
  HotelPayload,
  HotelPhoto,
  HotelSearchResult,
  Room,
  RoomPayload,
} from "../model/types";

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

  updateHotel: (id: number, payload: Partial<HotelPayload>) =>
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

  getMyHotels: () =>
    bookingApi.get<Hotel[]>("/api/hotels/manager/my-hotels").then((r) => r.data),

  getMyHotel: (id: number) =>
    bookingApi.get<Hotel>(`/api/hotels/manager/${id}`).then((r) => r.data),

  createManagerHotel: (payload: HotelPayload) =>
    bookingApi.post<Hotel>("/api/hotels/manager", payload).then((r) => r.data),

  updateManagerHotel: (id: number, payload: Partial<HotelPayload>) =>
    bookingApi.put<Hotel>(`/api/hotels/manager/${id}`, payload).then((r) => r.data),

  deleteManagerHotel: (id: number) =>
    bookingApi.delete(`/api/hotels/manager/${id}`).then((r) => r.data),

  submitManagerHotel: (id: number) =>
    bookingApi.post<Hotel>(`/api/hotels/manager/${id}/submit`).then((r) => r.data),

  uploadHotelPhoto: (hotelId: number, file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return bookingApi
      .post<HotelPhoto>(`/api/hotels/admin/${hotelId}/photos`, formData)
      .then((r) => r.data);
  },

  deleteHotelPhoto: (hotelId: number, photoUrl: string) =>
    bookingApi
      .delete(`/api/hotels/admin/${hotelId}/photos`, { params: { photoUrl } })
      .then((r) => r.data),

  assignHotelManager: (hotelId: number, managerId: number) =>
    bookingApi
      .put<Hotel>(`/api/hotels/admin/${hotelId}/manager`, null, { params: { managerId } })
      .then((r) => r.data),

  approveHotel: (hotelId: number) =>
    bookingApi.post<Hotel>(`/api/hotels/admin/${hotelId}/approve`).then((r) => r.data),

  rejectHotel: (hotelId: number, reviewNotes?: string) =>
    bookingApi
      .post<Hotel>(`/api/hotels/admin/${hotelId}/reject`, null, {
        params: reviewNotes ? { reviewNotes } : undefined,
      })
      .then((r) => r.data),
};
