import { API_URLS } from "../../../shared/config/env";
import { createApiClient } from "../../../shared/api/http";
import type { Booking, CreateBookingPayload } from "../model/types";

const bookingApi = createApiClient(API_URLS.booking);

export const bookingApiClient = {
  getMyBookings: () =>
    bookingApi.get<Booking[]>("/api/bookings/my-bookings").then((r) => r.data),

  createBooking: (payload: CreateBookingPayload) =>
    bookingApi.post<Booking>("/api/bookings", payload).then((r) => r.data),

  cancelBooking: (id: number) =>
    bookingApi.put<Booking>(`/api/bookings/${id}/cancel`).then((r) => r.data),
};
