import { API_URLS } from "../../../shared/config/env";
import { createApiClient } from "../../../shared/api/http";
import type { Order, OrderAdminStats, PayBookingPayload, PaymentStatus } from "../model/types";

const orderApi = createApiClient(API_URLS.order);

export const orderApiClient = {
  getMyOrders: () => orderApi.get<Order[]>("/api/orders/my-orders").then((r) => r.data),

  getOrderByBookingId: (bookingId: number) =>
    orderApi.get<Order>(`/api/orders/booking/${bookingId}`).then((r) => r.data),

  getOrderById: (orderId: number) =>
    orderApi.get<Order>(`/api/orders/${orderId}`).then((r) => r.data),

  payBooking: (payload: PayBookingPayload) =>
    orderApi.post<Order>("/api/orders/pay-booking", payload).then((r) => r.data),

  getAllOrders: () => orderApi.get<Order[]>("/api/orders/admin/all").then((r) => r.data),

  getPaidOrders: () =>
    orderApi.get<Order[]>("/api/orders/admin/paid").then((r) => r.data),

  getPendingOrders: () =>
    orderApi.get<Order[]>("/api/orders/admin/pending").then((r) => r.data),

  getAdminStats: () =>
    orderApi.get<OrderAdminStats>("/api/orders/admin/stats").then((r) => r.data),

  getOrderCountByStatus: (status: PaymentStatus) =>
    orderApi
      .get<number>(`/api/orders/admin/stats/count-by-status/${status}`)
      .then((r) => r.data),
};
