import { API_URLS } from "../../../shared/config/env";
import { createApiClient } from "../../../shared/api/http";
import type {
  Booking,
  BookingStatus,
  CreateBookingForClientPayload,
  CreateBookingPayload,
} from "../model/types";

const bookingApi = createApiClient(API_URLS.booking);

export const bookingApiClient = {
  getMyBookings: () =>
    bookingApi.get<Booking[]>("/api/bookings/my-bookings").then((r) => r.data),

  createBooking: (payload: CreateBookingPayload) =>
    bookingApi.post<Booking>("/api/bookings", payload).then((r) => r.data),

  cancelBooking: (id: number) =>
    bookingApi.put<Booking>(`/api/bookings/${id}/cancel`).then((r) => r.data),

  getAllBookings: () =>
    bookingApi.get<Booking[]>("/api/bookings/admin/all").then((r) => r.data),

  updateBookingStatus: (id: number, status: BookingStatus) =>
    bookingApi
      .put<Booking>(`/api/bookings/${id}/status`, null, { params: { status } })
      .then((r) => r.data),

  getBookingCountByStatus: (status: BookingStatus) =>
    bookingApi
      .get<number>(`/api/bookings/admin/stats/count-by-status/${status}`)
      .then((r) => r.data),

  getTravelAgentBookings: () =>
    bookingApi
      .get<Booking[]>("/api/bookings/travel-agent/my-bookings")
      .then((r) => r.data),

  getTravelAgentBookingsByStatus: (status: BookingStatus) =>
    bookingApi
      .get<Booking[]>(`/api/bookings/travel-agent/bookings/by-status/${status}`)
      .then((r) => r.data),

  cancelTravelAgentBooking: (id: number) =>
    bookingApi
      .put<Booking>(`/api/bookings/travel-agent/${id}/cancel`)
      .then((r) => r.data),

  createBookingForClient: (payload: CreateBookingForClientPayload) =>
    bookingApi
      .post<Booking>("/api/bookings/travel-agent/create-for-client", payload)
      .then((r) => r.data),
};
