import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "../../../../features/auth/model/AuthContext";
import { userApiClient } from "../../../../entities/user/api/userApi";
import { bookingApiClient } from "../../../../entities/booking/api/bookingApi";
import { orderApiClient } from "../../../../entities/order/api/orderApi";
import type { AdminUser } from "../../../../entities/user/model/types";
import type { Booking, BookingStatus } from "../../../../entities/booking/model/types";
import type { Order } from "../../../../entities/order/model/types";
import { formatPrice } from "../../../../shared/lib/format";
import { errorMessage } from "../../../../shared/lib/error";
import { Spinner } from "../../../../shared/ui/Spinner";
import {
  AdminCard,
  AdminError,
  AdminPageHeader,
  AdminToolbar,
  BarChart,
  DonutChart,
  LineChart,
  StatCard,
  type BarDatum,
} from "../../../admin/ui/components/AdminUI";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const monthKey = (iso: string | null | undefined): string | null => {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.getFullYear()}-${d.getMonth()}`;
};

const monthLabel = (key: string) => {
  const [y, m] = key.split("-").map(Number);
  return `${MONTHS[m]} '${String(y).slice(2)}`;
};

const STATUS_COLORS: Record<BookingStatus, string> = {
  RESERVED: "#f0b429",
  PAID: "#6197df",
  CONFIRMED: "#347bd4",
  COMPLETED: "#58a55c",
  CANCELLED: "#d9534f",
};

export const AgentAnalyticsPage = () => {
  const { user } = useAuth();
  const agentKey = user?.travelAgentId ?? user?.id ?? null;

  const [clients, setClients] = useState<AdminUser[] | null>(null);
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [rangeMonths, setRangeMonths] = useState("6");

  const load = useCallback(async () => {
    if (agentKey == null) return;
    try {
      const [c, b, o] = await Promise.all([
        userApiClient.getClientsByTravelAgent(agentKey).catch(() => [] as AdminUser[]),
        bookingApiClient.getTravelAgentBookings().catch(() => [] as Booking[]),
        orderApiClient.getMyOrders().catch(() => [] as Order[]),
      ]);
      setClients(c);
      setBookings(b);
      setOrders(o);
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [agentKey]);

  useEffect(() => {
    void load();
  }, [load]);

  const monthBuckets = useMemo(() => {
    const months = Number(rangeMonths);
    const now = new Date();
    const keys: string[] = [];
    for (let i = months - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      keys.push(`${d.getFullYear()}-${d.getMonth()}`);
    }
    return keys;
  }, [rangeMonths]);

  const bookingsPerMonth = useMemo<BarDatum[]>(() => {
    const counts = new Map<string, number>();
    for (const b of bookings ?? []) {
      const k = monthKey(b.bookingDate ?? b.createdAt);
      if (k) counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    return monthBuckets.map((k) => ({ label: monthLabel(k), value: counts.get(k) ?? 0 }));
  }, [bookings, monthBuckets]);

  const revenuePerMonth = useMemo(() => {
    const totals = new Map<string, number>();
    const bookingMonth = new Map((bookings ?? []).map((b) => [b.id, monthKey(b.bookingDate ?? b.createdAt)]));
    for (const o of orders) {
      if (o.paymentStatus !== "COMPLETED") continue;
      const k = (o.bookingId != null ? bookingMonth.get(o.bookingId) : null) ?? monthKey(o.paymentDate ?? o.createdAt);
      if (!k) continue;
      totals.set(k, (totals.get(k) ?? 0) + Number(o.amount ?? 0));
    }
    return monthBuckets.map((k) => ({ label: monthLabel(k), value: totals.get(k) ?? 0 }));
  }, [orders, bookings, monthBuckets]);

  const statusSegments = useMemo(() => {
    const counts = new Map<BookingStatus, number>();
    for (const b of bookings ?? []) counts.set(b.status, (counts.get(b.status) ?? 0) + 1);
    return (Object.keys(STATUS_COLORS) as BookingStatus[])
      .map((s) => ({ label: s, value: counts.get(s) ?? 0, color: STATUS_COLORS[s] }))
      .filter((s) => s.value > 0);
  }, [bookings]);

  const topHotels = useMemo<BarDatum[]>(() => {
    const counts = new Map<string, number>();
    for (const b of bookings ?? []) {
      if (b.bookingType !== "HOTEL") continue;
      const name = b.hotelName ?? `Hotel #${b.hotelId ?? "unknown"}`;
      counts.set(name, (counts.get(name) ?? 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([label, value]) => ({ label, value }));
  }, [bookings]);

  const totalRevenue = useMemo(
    () => orders.filter((o) => o.paymentStatus === "COMPLETED").reduce((s, o) => s + Number(o.amount ?? 0), 0),
    [orders],
  );

  if (error) {
    return (
      <>
        <AdminPageHeader title="Analytics" description="Performance insights for your agency." />
        <AdminError message={error} onRetry={() => void load()} />
      </>
    );
  }
  if (clients === null || bookings === null) {
    return <Spinner label="Loading analytics…" />;
  }

  return (
    <>
      <AdminPageHeader
        title="Analytics"
        description="Bookings, revenue and client activity for your agency."
      />

      <AdminToolbar>
        <select
          className="field__control field__control--select"
          style={{ maxWidth: 200 }}
          aria-label="Time range"
          value={rangeMonths}
          onChange={(e) => setRangeMonths(e.target.value)}
        >
          <option value="3">Last 3 months</option>
          <option value="6">Last 6 months</option>
          <option value="12">Last 12 months</option>
        </select>
      </AdminToolbar>

      <div className="admin-grid admin-grid--stats">
        <StatCard label="Clients" value={clients.length} hint="Registered clients" accent="blue" />
        <StatCard label="Bookings" value={bookings.length} hint="All time" />
        <StatCard
          label="Completed"
          value={bookings.filter((b) => b.status === "COMPLETED").length}
          hint="Finished stays"
          accent="green"
        />
        <StatCard label="Revenue" value={formatPrice(totalRevenue)} hint="Completed payments" accent="amber" />
      </div>

      <div className="admin-grid admin-grid--2">
        <AdminCard>
          <h3 className="admin-card__title">Bookings per month</h3>
          <BarChart data={bookingsPerMonth} />
        </AdminCard>
        <AdminCard>
          <h3 className="admin-card__title">Revenue per month</h3>
          <LineChart data={revenuePerMonth.map((d) => ({ label: d.label, value: d.value }))} />
        </AdminCard>
        <AdminCard>
          <h3 className="admin-card__title">Bookings by status</h3>
          <DonutChart segments={statusSegments} />
        </AdminCard>
        <AdminCard>
          <h3 className="admin-card__title">Top hotels</h3>
          <BarChart data={topHotels} />
        </AdminCard>
      </div>
    </>
  );
};
