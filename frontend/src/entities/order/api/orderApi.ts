import { API_URLS } from "../../../shared/config/env";
import { createApiClient } from "../../../shared/api/http";
import type { Order, PayBookingPayload } from "../model/types";

const orderApi = createApiClient(API_URLS.order);

export const orderApiClient = {
  getMyOrders: () => orderApi.get<Order[]>("/api/orders/my-orders").then((r) => r.data),

  getOrderByBookingId: (bookingId: number) =>
    orderApi.get<Order>(`/api/orders/booking/${bookingId}`).then((r) => r.data),

  payBooking: (payload: PayBookingPayload) =>
    orderApi.post<Order>("/api/orders/pay-booking", payload).then((r) => r.data),
};
