import { useCallback, useEffect, useMemo, useState } from "react";
import { userApiClient } from "../../../../entities/user/api/userApi";
import { bookingApiClient } from "../../../../entities/booking/api/bookingApi";
import { orderApiClient } from "../../../../entities/order/api/orderApi";
import { hotelApi } from "../../../../entities/hotel/api/hotelApi";
import { notificationApiClient } from "../../../../entities/notification/api/notificationApi";
import type { Booking } from "../../../../entities/booking/model/types";
import type { Order } from "../../../../entities/order/model/types";
import { formatPrice } from "../../../../shared/lib/format";
import { errorMessage } from "../../../../shared/lib/error";
import { Spinner } from "../../../../shared/ui/Spinner";
import {
  AdminCard,
  AdminError,
  AdminPageHeader,
  BarChart,
  LineChart,
  StatCard,
} from "../components/AdminUI";

interface DashboardData {
  totalUsers: number;
  totalHotels: number;
  totalBookings: number;
  totalOrders: number;
  revenue: number;
  pendingPayments: number;
  failedPayments: number;
  bookings: Booking[];
  orders: Order[];
  notificationsFailed: number;
}

const lastMonths = (bookings: Booking[], orders: Order[]) => {
  const now = new Date();
  const months: { key: string; label: string }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({
      key: `${d.getFullYear()}-${d.getMonth()}`,
      label: d.toLocaleDateString("en-US", { month: "short" }),
    });
  }
  const bookingCounts = new Map(months.map((m) => [m.key, 0]));
  const revenue = new Map(months.map((m) => [m.key, 0]));
  for (const b of bookings) {
    const d = b.bookingDate ?? b.createdAt;
    if (!d) continue;
    const date = new Date(d);
    const key = `${date.getFullYear()}-${date.getMonth()}`;
    if (bookingCounts.has(key)) bookingCounts.set(key, (bookingCounts.get(key) ?? 0) + 1);
  }
  for (const o of orders) {
    if (o.paymentStatus !== "COMPLETED") continue;
    const d = o.paymentDate ?? o.createdAt;
    if (!d) continue;
    const date = new Date(d);
    const key = `${date.getFullYear()}-${date.getMonth()}`;
    if (revenue.has(key)) revenue.set(key, (revenue.get(key) ?? 0) + Number(o.amount ?? 0));
  }
  return {
    bookings: months.map((m) => ({ label: m.label, value: bookingCounts.get(m.key) ?? 0 })),
    revenue: months.map((m) => ({ label: m.label, value: Math.round((revenue.get(m.key) ?? 0) * 100) / 100 })),
  };
};

export const AdminDashboardPage = () => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [userStats, hotels, bookings, orders, orderStats, notifications] = await Promise.all([
        userApiClient.getAdminStats().catch(() => null),
        hotelApi.getAllHotelsAdmin({ page: 0, size: 1 }).catch(() => null),
        bookingApiClient.getAllBookings().catch(() => [] as Booking[]),
        orderApiClient.getAllOrders().catch(() => [] as Order[]),
        orderApiClient.getAdminStats().catch(() => null),
        notificationApiClient.getAll().catch(() => []),
      ]);
      const revenue = orders
        .filter((o) => o.paymentStatus === "COMPLETED")
        .reduce((sum, o) => sum + Number(o.amount ?? 0), 0);
      setData({
        totalUsers: userStats?.total ?? 0,
        totalHotels: hotels?.totalElements ?? 0,
        totalBookings: bookings.length,
        totalOrders: orders.length,
        revenue,
        pendingPayments: orderStats?.pending ?? orders.filter((o) => o.paymentStatus === "PENDING").length,
        failedPayments: orderStats?.failed ?? orders.filter((o) => o.paymentStatus === "FAILED").length,
        bookings,
        orders,
        notificationsFailed: notifications.filter((n) => n.status === "FAILED").length,
      });
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const charts = useMemo(
    () => (data ? lastMonths(data.bookings, data.orders) : null),
    [data],
  );

  const bookingByStatus = useMemo(() => {
    if (!data) return [];
    const counts = new Map<string, number>();
    for (const b of data.bookings) counts.set(b.status, (counts.get(b.status) ?? 0) + 1);
    return [...counts.entries()].map(([label, value]) => ({ label, value }));
  }, [data]);

  const paymentByStatus = useMemo(() => {
    if (!data) return [];
    const counts = new Map<string, number>();
    for (const o of data.orders) counts.set(o.paymentStatus, (counts.get(o.paymentStatus) ?? 0) + 1);
    return [...counts.entries()].map(([label, value]) => ({ label, value }));
  }, [data]);

  if (error) return <AdminError message={error} onRetry={() => void load()} />;
  if (!data) return <Spinner label="Loading dashboard…" />;

  return (
    <>
      <AdminPageHeader
        title="Dashboard"
        description="System-wide overview of users, hotels, bookings, orders and revenue."
      />

      <div className="admin-grid admin-grid--stats">
        <StatCard label="Total users" value={data.totalUsers} hint="Registered accounts" accent="blue" />
        <StatCard label="Hotels" value={data.totalHotels} hint="Listed properties" />
        <StatCard label="Bookings" value={data.totalBookings} hint="All time" accent="blue" />
        <StatCard label="Orders" value={data.totalOrders} hint="Payment records" />
        <StatCard label="Revenue" value={formatPrice(data.revenue)} hint="Completed payments" accent="green" />
        <StatCard label="Pending payments" value={data.pendingPayments} hint="Awaiting completion" accent="amber" />
        <StatCard label="Failed payments" value={data.failedPayments} hint="Requires attention" accent="red" />
        <StatCard label="Failed notifications" value={data.notificationsFailed} hint="Delivery issues" accent="red" />
      </div>

      <div className="admin-grid admin-grid--2">
        <AdminCard>
          <h3 className="admin-card__title">Bookings — last 6 months</h3>
          <LineChart data={charts?.bookings ?? []} />
        </AdminCard>
        <AdminCard>
          <h3 className="admin-card__title">Revenue — last 6 months</h3>
          <LineChart data={charts?.revenue ?? []} />
        </AdminCard>
        <AdminCard>
          <h3 className="admin-card__title">Bookings by status</h3>
          <BarChart data={bookingByStatus} />
        </AdminCard>
        <AdminCard>
          <h3 className="admin-card__title">Orders by payment status</h3>
          <BarChart data={paymentByStatus} />
        </AdminCard>
      </div>
    </>
  );
};
