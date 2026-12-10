import { useCallback, useEffect, useMemo, useState } from "react";
import { userApiClient } from "../../../../entities/user/api/userApi";
import { bookingApiClient } from "../../../../entities/booking/api/bookingApi";
import { orderApiClient } from "../../../../entities/order/api/orderApi";
import { hotelApi } from "../../../../entities/hotel/api/hotelApi";
import type { Booking } from "../../../../entities/booking/model/types";
import type { Order } from "../../../../entities/order/model/types";
import type { AdminUser, UserRole } from "../../../../entities/user/model/types";
import type { Hotel } from "../../../../entities/hotel/model/types";
import { formatPrice } from "../../../../shared/lib/format";
import { errorMessage } from "../../../../shared/lib/error";
import { Spinner } from "../../../../shared/ui/Spinner";
import {
  AdminCard,
  AdminError,
  AdminPageHeader,
  BarChart,
  DonutChart,
  LineChart,
  StatCard,
} from "../components/AdminUI";

const ROLE_COLORS: Record<UserRole, string> = {
  USER: "#6197df",
  MANAGER: "#347bd4",
  TRAVEL_AGENT: "#e8b64c",
  ADMIN: "#c96f6f",
};

const monthKey = (d: string | null) => {
  if (!d) return null;
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return null;
  return `${date.getFullYear()}-${date.getMonth()}`;
};

const monthLabel = (key: string) => {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m, 1).toLocaleDateString("en-US", { month: "short", year: "2-digit" });
};

export const AdminAnalyticsPage = () => {
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [u, b, o, h] = await Promise.all([
        userApiClient.getAllUsers().catch(() => [] as AdminUser[]),
        bookingApiClient.getAllBookings().catch(() => [] as Booking[]),
        orderApiClient.getAllOrders().catch(() => [] as Order[]),
        hotelApi.getAllHotels().catch(() => [] as Hotel[]),
      ]);
      setUsers(u);
      setBookings(b);
      setOrders(o);
      setHotels(h);
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const roleSegments = useMemo(() => {
    const counts = new Map<UserRole, number>();
    for (const u of users ?? []) counts.set(u.role, (counts.get(u.role) ?? 0) + 1);
    return [...counts.entries()].map(([role, value]) => ({
      label: role,
      value,
      color: ROLE_COLORS[role],
    }));
  }, [users]);

  const bookingTypeData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const b of bookings) counts.set(b.bookingType, (counts.get(b.bookingType) ?? 0) + 1);
    return [...counts.entries()].map(([label, value]) => ({ label, value }));
  }, [bookings]);

  const monthly = useMemo(() => {
    const now = new Date();
    const keys: string[] = [];
    for (let i = 5; i >= 0; i--) {
      keys.push(`${now.getFullYear()}-${now.getMonth() - i}`);
    }
    const normalized = keys.map((k) => {
      const [y, m] = k.split("-").map(Number);
      const d = new Date(y, m, 1);
      return `${d.getFullYear()}-${d.getMonth()}`;
    });
    const bookingCounts = new Map(normalized.map((k) => [k, 0]));
    const revenue = new Map(normalized.map((k) => [k, 0]));
    const orderCounts = new Map(normalized.map((k) => [k, 0]));

    for (const b of bookings) {
      const k = monthKey(b.bookingDate ?? b.createdAt);
      if (k && bookingCounts.has(k)) bookingCounts.set(k, (bookingCounts.get(k) ?? 0) + 1);
    }
    for (const o of orders) {
      const k = monthKey(o.createdAt);
      if (k && orderCounts.has(k)) orderCounts.set(k, (orderCounts.get(k) ?? 0) + 1);
      if (o.paymentStatus === "COMPLETED") {
        const rk = monthKey(o.paymentDate ?? o.createdAt);
        if (rk && revenue.has(rk)) revenue.set(rk, (revenue.get(rk) ?? 0) + Number(o.amount ?? 0));
      }
    }
    return {
      labels: normalized.map(monthLabel),
      bookings: normalized.map((k) => ({ label: monthLabel(k), value: bookingCounts.get(k) ?? 0 })),
      orders: normalized.map((k) => ({ label: monthLabel(k), value: orderCounts.get(k) ?? 0 })),
      revenue: normalized.map((k) => ({
        label: monthLabel(k),
        value: Math.round((revenue.get(k) ?? 0) * 100) / 100,
      })),
    };
  }, [bookings, orders]);

  const topHotels = useMemo(() => {
    const counts = new Map<string, number>();
    for (const b of bookings) {
      if (b.bookingType !== "HOTEL") continue;
      const name = b.hotelName ?? `Hotel #${b.id}`;
      counts.set(name, (counts.get(name) ?? 0) + 1);
    }
    const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
    return sorted.map(([label, value]) => ({ label: label.length > 18 ? `${label.slice(0, 18)}…` : label, value, full: label }));
  }, [bookings]);

  const paymentMethods = useMemo(() => {
    const counts = new Map<string, number>();
    for (const o of orders) {
      const m = o.paymentMethod ?? "UNKNOWN";
      counts.set(m, (counts.get(m) ?? 0) + 1);
    }
    return [...counts.entries()].map(([label, value]) => ({ label, value }));
  }, [orders]);

  const kpis = useMemo(() => {
    const paidOrders = orders.filter((o) => o.paymentStatus === "COMPLETED");
    const revenue = paidOrders.reduce((s, o) => s + Number(o.amount ?? 0), 0);
    const activeUsers = (users ?? []).filter((u) => u.enabled).length;
    const conversion = bookings.length > 0 ? Math.round((paidOrders.length / Math.max(orders.length, 1)) * 100) : 0;
    return {
      revenue,
      avgOrder: paidOrders.length > 0 ? revenue / paidOrders.length : 0,
      activeUsers,
      conversion,
      totalUsers: users?.length ?? 0,
    };
  }, [orders, users, bookings.length]);

  if (error) return <AdminError message={error} onRetry={() => void load()} />;
  if (users === null) return <Spinner label="Building analytics…" />;

  return (
    <>
      <AdminPageHeader
        title="System Analytics"
        description="Comprehensive reports on users, bookings, orders, revenue and platform activity."
      />

      <div className="admin-grid admin-grid--stats">
        <StatCard label="Total revenue" value={formatPrice(kpis.revenue)} accent="green" />
        <StatCard label="Avg. order value" value={formatPrice(kpis.avgOrder)} />
        <StatCard label="Active users" value={kpis.activeUsers} hint={`of ${kpis.totalUsers} total`} accent="blue" />
        <StatCard label="Payment success rate" value={`${kpis.conversion}%`} hint="Completed / all orders" />
      </div>

      <div className="admin-grid admin-grid--2">
        <AdminCard>
          <h3 className="admin-card__title">Users by role</h3>
          <DonutChart segments={roleSegments} />
        </AdminCard>
        <AdminCard>
          <h3 className="admin-card__title">Bookings by type</h3>
          <BarChart data={bookingTypeData} />
        </AdminCard>
        <AdminCard>
          <h3 className="admin-card__title">Bookings per month</h3>
          <LineChart data={monthly.bookings} />
        </AdminCard>
        <AdminCard>
          <h3 className="admin-card__title">Orders per month</h3>
          <LineChart data={monthly.orders} />
        </AdminCard>
        <AdminCard>
          <h3 className="admin-card__title">Revenue per month</h3>
          <LineChart data={monthly.revenue} />
        </AdminCard>
        <AdminCard>
          <h3 className="admin-card__title">Top hotels by bookings</h3>
          <BarChart data={topHotels} />
        </AdminCard>
        <AdminCard>
          <h3 className="admin-card__title">Orders by payment method</h3>
          <BarChart data={paymentMethods} />
        </AdminCard>
        <AdminCard>
          <h3 className="admin-card__title">Platform totals</h3>
          <div className="admin-detail">
            <div className="admin-detail__row"><span>Users</span><strong>{users.length}</strong></div>
            <div className="admin-detail__row"><span>Hotels</span><strong>{hotels.length}</strong></div>
            <div className="admin-detail__row"><span>Bookings</span><strong>{bookings.length}</strong></div>
            <div className="admin-detail__row"><span>Orders</span><strong>{orders.length}</strong></div>
            <div className="admin-detail__row"><span>Completed payments</span><strong>{orders.filter((o) => o.paymentStatus === "COMPLETED").length}</strong></div>
            <div className="admin-detail__row"><span>Failed payments</span><strong>{orders.filter((o) => o.paymentStatus === "FAILED").length}</strong></div>
            <div className="admin-detail__row"><span>Cancelled bookings</span><strong>{bookings.filter((b) => b.status === "CANCELLED").length}</strong></div>
          </div>
        </AdminCard>
      </div>
    </>
  );
};
