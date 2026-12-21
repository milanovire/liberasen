import { describe, expect, it, vi, beforeEach } from "vitest";
import { userApiClient, authApi } from "./user/api/userApi";
import { orderApiClient } from "./order/api/orderApi";
import { bookingApiClient } from "./booking/api/bookingApi";
import { notificationApiClient } from "./notification/api/notificationApi";
import { hotelApi } from "./hotel/api/hotelApi";

const client = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
  delete: vi.fn(),
}));

vi.mock("../shared/api/http", () => ({
  createApiClient: vi.fn(() => client),
}));

const ok = (data: unknown = { ok: true }) => Promise.resolve({ data });

describe("entity API clients", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    client.get.mockImplementation((url: string) => ok({ url }));
    client.post.mockImplementation((url: string) => ok({ url }));
    client.put.mockImplementation((url: string) => ok({ url }));
    client.delete.mockImplementation((url: string) => ok({ url }));
  });

  it("userApiClient methods hit expected endpoints", async () => {
    await userApiClient.getProfile();
    expect(client.get).toHaveBeenCalledWith("/api/users/profile");

    await userApiClient.updateProfile({ firstName: "A" });
    expect(client.put).toHaveBeenCalledWith("/api/users/profile", null, { params: { firstName: "A" } });

    await userApiClient.getAllUsers();
    expect(client.get).toHaveBeenCalledWith("/api/users");

    await userApiClient.getUsersByRole("ADMIN");
    expect(client.get).toHaveBeenCalledWith("/api/users/role/ADMIN");

    await userApiClient.getAdminStats();
    expect(client.get).toHaveBeenCalledWith("/api/users/admin/stats");

    await userApiClient.updateUserRole(3, "MANAGER");
    expect(client.put).toHaveBeenCalledWith("/api/users/3/role", null, { params: { role: "MANAGER" } });

    await userApiClient.updateUserStatus(3, false);
    expect(client.put).toHaveBeenCalledWith("/api/users/3/status", null, { params: { enabled: false } });

    await userApiClient.getClientsByTravelAgent(7);
    expect(client.get).toHaveBeenCalledWith("/api/users/travel-agent/7/clients");

    await userApiClient.createStaffAccount({ firstName: "S", lastName: "T", email: "s@x.com", password: "pw1234", role: "MANAGER" });
    expect(client.post).toHaveBeenCalledWith("/api/users/admin/staff", expect.objectContaining({ email: "s@x.com" }));

    await userApiClient.deleteUser(9);
    expect(client.delete).toHaveBeenCalledWith("/api/users/9");

    await userApiClient.getAuditLogs({ action: "LOGIN", page: 0, size: 50 });
    expect(client.get).toHaveBeenCalledWith("/api/users/admin/audit-logs", { params: { action: "LOGIN", page: 0, size: 50 } });

    await userApiClient.uploadAvatar(new File(["x"], "a.png"));
    expect(client.post).toHaveBeenCalledWith("/api/users/profile/avatar", expect.any(FormData));

    await userApiClient.deleteAvatar();
    expect(client.delete).toHaveBeenCalledWith("/api/users/profile/avatar");
  });

  it("authApi methods", async () => {
    await authApi.login({ email: "a@b.com", password: "x" } as never);
    expect(client.post).toHaveBeenCalledWith("/api/auth/login", { email: "a@b.com", password: "x" });

    await authApi.register({} as never);
    expect(client.post).toHaveBeenCalledWith("/api/auth/register", {});

    await authApi.refresh("rt");
    expect(client.post).toHaveBeenCalledWith("/api/auth/refresh", "rt", expect.anything());

    await authApi.forgotPassword("a@b.com");
    expect(client.post).toHaveBeenCalledWith("/api/auth/forgot-password", { email: "a@b.com" });

    await authApi.resetPassword({ email: "a@b.com", code: "1", newPassword: "pw" });
    expect(client.post).toHaveBeenCalledWith("/api/auth/reset-password", { email: "a@b.com", code: "1", newPassword: "pw" });
  });

  it("orderApiClient methods", async () => {
    await orderApiClient.getMyOrders();
    expect(client.get).toHaveBeenCalledWith("/api/orders/my-orders");
    await orderApiClient.getOrderByBookingId(4);
    expect(client.get).toHaveBeenCalledWith("/api/orders/booking/4");
    await orderApiClient.payBooking({ bookingId: 4 });
    expect(client.post).toHaveBeenCalledWith("/api/orders/pay-booking", { bookingId: 4 });
    await orderApiClient.getAllOrders();
    expect(client.get).toHaveBeenCalledWith("/api/orders/admin/all");
    await orderApiClient.getPaidOrders();
    expect(client.get).toHaveBeenCalledWith("/api/orders/admin/paid");
    await orderApiClient.getPendingOrders();
    expect(client.get).toHaveBeenCalledWith("/api/orders/admin/pending");
    await orderApiClient.getAdminStats();
    expect(client.get).toHaveBeenCalledWith("/api/orders/admin/stats");
    await orderApiClient.getOrderCountByStatus("COMPLETED");
    expect(client.get).toHaveBeenCalledWith("/api/orders/admin/stats/count-by-status/COMPLETED");
  });

  it("bookingApiClient methods", async () => {
    await bookingApiClient.getMyBookings();
    expect(client.get).toHaveBeenCalledWith("/api/bookings/my-bookings");
    await bookingApiClient.createBooking({ bookingType: "HOTEL" } as never);
    expect(client.post).toHaveBeenCalledWith("/api/bookings", { bookingType: "HOTEL" });
    await bookingApiClient.cancelBooking(5);
    expect(client.put).toHaveBeenCalledWith("/api/bookings/5/cancel");
    await bookingApiClient.getAllBookings();
    expect(client.get).toHaveBeenCalledWith("/api/bookings/admin/all");
    await bookingApiClient.updateBookingStatus(5, "CONFIRMED");
    expect(client.put).toHaveBeenCalledWith("/api/bookings/5/status", null, { params: { status: "CONFIRMED" } });
    await bookingApiClient.getBookingCountByStatus("PAID");
    expect(client.get).toHaveBeenCalledWith("/api/bookings/admin/stats/count-by-status/PAID");
  });

  it("notificationApiClient methods incl. getAll dedup", async () => {
    await notificationApiClient.getByStatus("FAILED");
    expect(client.get).toHaveBeenCalledWith("/api/notifications/status/FAILED");
    await notificationApiClient.getByUser(2);
    expect(client.get).toHaveBeenCalledWith("/api/notifications/user/2");
    await notificationApiClient.retryFailed();
    expect(client.post).toHaveBeenCalledWith("/api/notifications/retry-failed");
    await notificationApiClient.markSent("n1");
    expect(client.put).toHaveBeenCalledWith("/api/notifications/n1/mark-sent");
    await notificationApiClient.markAsRead("n1");
    expect(client.put).toHaveBeenCalledWith("/api/notifications/n1/read");
    await notificationApiClient.getUnreadCount(2);
    expect(client.get).toHaveBeenCalledWith("/api/notifications/user/2/unread-count");

    client.get.mockImplementation((url: string) => {
      if (url.includes("/status/PENDING")) return ok([{ id: "a" }, { id: "b" }]);
      if (url.includes("/status/SENT")) return ok([{ id: "b" }, { id: "c" }]);
      return ok([]);
    });
    const all = await notificationApiClient.getAll();
    expect(all.map((n) => n.id)).toEqual(["a", "b", "c"]);
  });

  it("hotelApi methods", async () => {
    await hotelApi.getHotels({ page: 1, size: 5 });
    expect(client.get).toHaveBeenCalledWith("/api/hotels/public", { params: { page: 1, size: 5 } });

    await hotelApi.searchHotels({ q: "paris", size: 5 });
    expect(client.get).toHaveBeenCalledWith("/api/search", { params: { q: "paris", size: 5 } });

    await hotelApi.getHotel(3);
    expect(client.get).toHaveBeenCalledWith("/api/hotels/public/3");
    await hotelApi.getCountries();
    expect(client.get).toHaveBeenCalledWith("/api/hotels/public/countries");
    await hotelApi.getHotelRooms(3);
    expect(client.get).toHaveBeenCalledWith("/api/hotels/public/3/rooms");
    await hotelApi.searchHotelsByCity("Paris");
    expect(client.get).toHaveBeenCalledWith("/api/hotels/public/search/city/Paris");
    await hotelApi.searchHotelsByCountry("France");
    expect(client.get).toHaveBeenCalledWith("/api/hotels/public/search/country/France");
    await hotelApi.searchHotelsByName("Grand");
    expect(client.get).toHaveBeenCalledWith("/api/hotels/search/name/Grand");

    await hotelApi.getAllHotelsAdmin({ page: 0 });
    expect(client.get).toHaveBeenCalledWith("/api/hotels/admin/all", { params: { page: 0 } });

    await hotelApi.createHotel({ name: "H" } as never);
    expect(client.post).toHaveBeenCalledWith("/api/hotels/admin", { name: "H" });
    await hotelApi.updateHotel(1, { name: "H2" } as never);
    expect(client.put).toHaveBeenCalledWith("/api/hotels/admin/1", { name: "H2" });
    await hotelApi.deleteHotel(1);
    expect(client.delete).toHaveBeenCalledWith("/api/hotels/admin/1");
    await hotelApi.getAllHotelRoomsAdmin(2);
    expect(client.get).toHaveBeenCalledWith("/api/hotels/admin/2/rooms/all");
    await hotelApi.createRoom({} as never);
    expect(client.post).toHaveBeenCalledWith("/api/hotels/admin/rooms", {});
    await hotelApi.updateRoom(4, {} as never);
    expect(client.put).toHaveBeenCalledWith("/api/hotels/admin/rooms/4", {});
    await hotelApi.deleteRoom(4);
    expect(client.delete).toHaveBeenCalledWith("/api/hotels/admin/rooms/4");
  });

  it("getAllHotels paginates when totalPages > 1", async () => {
    client.get.mockImplementation((_url: string, config?: any) => {
      const page = config?.params?.page ?? 0;
      return ok({
        content: [{ id: page }],
        totalElements: 3,
        totalPages: 3,
        number: page,
        size: 100,
      });
    });
    const all = await hotelApi.getAllHotels();
    expect(all).toHaveLength(3);
    expect(client.get).toHaveBeenCalledTimes(3);
  });

  it("getAllHotels returns single page directly", async () => {
    client.get.mockImplementation(() => ok({ content: [{ id: 1 }], totalPages: 1 }));
    const all = await hotelApi.getAllHotels();
    expect(all).toEqual([{ id: 1 }]);
    expect(client.get).toHaveBeenCalledTimes(1);
  });
});
