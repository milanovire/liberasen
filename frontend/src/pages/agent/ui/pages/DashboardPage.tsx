import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../../../features/auth/model/AuthContext";
import { userApiClient } from "../../../../entities/user/api/userApi";
import { bookingApiClient } from "../../../../entities/booking/api/bookingApi";
import { orderApiClient } from "../../../../entities/order/api/orderApi";
import { hotelApi } from "../../../../entities/hotel/api/hotelApi";
import type { AdminUser } from "../../../../entities/user/model/types";
import type { Booking, BookingStatus } from "../../../../entities/booking/model/types";
import type { Order } from "../../../../entities/order/model/types";
import type { Hotel } from "../../../../entities/hotel/model/types";
import { formatDate, formatPrice } from "../../../../shared/lib/format";
import { errorMessage } from "../../../../shared/lib/error";
import { Avatar } from "../../../../shared/ui/Avatar";
import { Button } from "../../../../shared/ui/Button";
import { Spinner } from "../../../../shared/ui/Spinner";
import {
  AdminCard,
  AdminError,
  AdminPageHeader,
  AdminTable,
  BarChart,
  BookingStatusBadge,
  DonutChart,
  StatCard,
  type BarDatum,
  type Column,
} from "../../../admin/ui/components/AdminUI";
import { RegisterClientModal } from "../components/RegisterClientModal";
import { CreateBookingModal } from "../components/CreateBookingModal";
import { BookingDetailModal } from "../components/BookingDetailModal";
import "./DashboardPage.scss";

const ACTIVE_STATUSES: BookingStatus[] = ["RESERVED", "PAID", "CONFIRMED"];
const PENDING_STATUSES: BookingStatus[] = ["RESERVED", "PAID"];
const FINAL_STATUSES: BookingStatus[] = ["CANCELLED", "COMPLETED"];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

const tripDate = (b: Booking): Date | null => {
  const raw = b.bookingType === "FLIGHT" ? b.departureDate : b.checkInDate ?? b.departureDate;
  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
};

const isUpcoming = (b: Booking): boolean => {
  if (FINAL_STATUSES.includes(b.status)) return false;
  const d = tripDate(b);
  return d !== null && d >= startOfToday();
};

const bookingDestination = (b: Booking, hotelsById: Map<number, Hotel>): string => {
  if (b.bookingType === "HOTEL") {
    const hotel = b.hotelId != null ? hotelsById.get(b.hotelId) : undefined;
    const place = [hotel?.city, hotel?.country].filter(Boolean).join(", ");
    return place || b.hotelName || "—";
  }
  if (b.bookingType === "FLIGHT") {
    return [b.originCity, b.destinationCity].filter(Boolean).join(" → ") || "—";
  }
  return b.taxiDestinationAddress ?? "—";
};

const monthKeyOf = (iso: string | null | undefined): string | null => {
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

export const AgentDashboardPage = () => {
  const { user } = useAuth();
  const agentKey = user?.travelAgentId ?? user?.id ?? null;

  const [clients, setClients] = useState<AdminUser[] | null>(null);
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [detail, setDetail] = useState<Booking | null>(null);

  const load = useCallback(async () => {
    if (agentKey == null) return;
    try {
      const [c, b, o, h] = await Promise.all([
        userApiClient.getClientsByTravelAgent(agentKey),
        bookingApiClient.getTravelAgentBookings(),
        orderApiClient.getMyOrders().catch(() => [] as Order[]),
        hotelApi.getAllHotels().catch(() => [] as Hotel[]),
      ]);
      setClients(c);
      setBookings(b);
      setOrders(o);
      setHotels(h);
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [agentKey]);

  useEffect(() => {
    void load();
  }, [load]);

  const hotelsById = useMemo(() => new Map(hotels.map((h) => [h.id, h])), [hotels]);

  const clientName = useMemo(() => {
    const map = new Map((clients ?? []).map((c) => [c.id, `${c.firstName} ${c.lastName}`]));
    if (user) map.set(user.id, `${user.firstName} ${user.lastName}`);
    return (userId: number) => map.get(userId) ?? `#${userId}`;
  }, [clients, user]);

  const orderByBooking = useMemo(() => new Map(orders.map((o) => [o.bookingId, o])), [orders]);

  const stats = useMemo(() => {
    const list = bookings ?? [];
    const activeClientIds = new Set<number>();
    for (const b of list) {
      if (ACTIVE_STATUSES.includes(b.status) || isUpcoming(b)) activeClientIds.add(b.userId);
    }
    const bookingValue = list
      .filter((b) => b.status !== "CANCELLED")
      .reduce((s, b) => s + (Number(b.price) || 0), 0);
    return {
      totalClients: clients?.length ?? 0,
      activeClients: activeClientIds.size,
      activeBookings: list.filter((b) => ACTIVE_STATUSES.includes(b.status)).length,
      pendingBookings: list.filter((b) => PENDING_STATUSES.includes(b.status)).length,
      upcomingTrips: list.filter(isUpcoming).length,
      completedTrips: list.filter((b) => b.status === "COMPLETED").length,
      totalOrders: orders.length,
      bookingValue,
    };
  }, [clients, bookings, orders]);

  const recentBookings = useMemo(
    () =>
      [...(bookings ?? [])]
        .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""))
        .slice(0, 6),
    [bookings],
  );

  const upcomingTrips = useMemo(
    () =>
      (bookings ?? [])
        .filter(isUpcoming)
        .sort((a, b) => (tripDate(a)?.getTime() ?? 0) - (tripDate(b)?.getTime() ?? 0))
        .slice(0, 6),
    [bookings],
  );

  const lastBookingByClient = useMemo(() => {
    const map = new Map<number, string>();
    for (const b of bookings ?? []) {
      const key = b.bookingDate ?? b.createdAt;
      if (!key) continue;
      const prev = map.get(b.userId);
      if (!prev || key > prev) map.set(b.userId, key);
    }
    return map;
  }, [bookings]);

  const upcomingByClient = useMemo(() => {
    const map = new Map<number, Booking>();
    for (const b of bookings ?? []) {
      if (!isUpcoming(b)) continue;
      const prev = map.get(b.userId);
      const d = tripDate(b)?.getTime() ?? 0;
      const pd = prev ? (tripDate(prev)?.getTime() ?? 0) : Infinity;
      if (!prev || d < pd) map.set(b.userId, b);
    }
    return map;
  }, [bookings]);

  const recentClients = useMemo(
    () =>
      [...(clients ?? [])]
        .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""))
        .slice(0, 6),
    [clients],
  );

  const bookingsPerMonth = useMemo<BarDatum[]>(() => {
    const counts = new Map<string, number>();
    for (const b of bookings ?? []) {
      const k = monthKeyOf(b.bookingDate ?? b.createdAt);
      if (k) counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    const now = new Date();
    const keys: string[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      keys.push(`${d.getFullYear()}-${d.getMonth()}`);
    }
    return keys.map((k) => ({ label: monthLabel(k), value: counts.get(k) ?? 0 }));
  }, [bookings]);

  const statusSegments = useMemo(
    () =>
      (Object.keys(STATUS_COLORS) as BookingStatus[])
        .map((s) => ({
          label: s,
          value: (bookings ?? []).filter((b) => b.status === s).length,
          color: STATUS_COLORS[s],
        }))
        .filter((s) => s.value > 0),
    [bookings],
  );

  const bookingColumns: Column<Booking>[] = [
    { key: "ref", header: "Reference", render: (b) => <strong>#{b.id}</strong> },
    { key: "customer", header: "Customer", render: (b) => clientName(b.userId) },
    {
      key: "hotel",
      header: "Hotel",
      render: (b) =>
        b.bookingType === "HOTEL"
          ? (b.hotelName ?? `#${b.hotelId ?? "—"}`)
          : b.bookingType === "FLIGHT"
            ? `${b.airline ?? "Flight"} ${b.flightNumber ?? ""}`.trim()
            : "Taxi",
    },
    { key: "destination", header: "Destination", render: (b) => bookingDestination(b, hotelsById) },
    { key: "checkin", header: "Check-in", render: (b) => formatDate(b.checkInDate ?? b.departureDate) },
    { key: "checkout", header: "Check-out", render: (b) => formatDate(b.checkOutDate ?? b.arrivalDate) },
    { key: "status", header: "Status", render: (b) => <BookingStatusBadge status={b.status} /> },
    {
      key: "actions",
      header: "",
      className: "admin-table__actions",
      render: (b) => (
        <Button size="sm" variant="secondary" onClick={() => setDetail(b)}>
          Details
        </Button>
      ),
    },
  ];

  const clientColumns: Column<AdminUser>[] = [
    {
      key: "client",
      header: "Customer",
      render: (c) => (
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Avatar userId={c.id} size={32} />
          <div>
            <strong>
              {c.firstName} {c.lastName}
            </strong>
            <div className="admin-muted">{c.email}</div>
          </div>
        </div>
      ),
    },
    { key: "registered", header: "Registered", render: (c) => formatDate(c.createdAt) },
    {
      key: "lastBooking",
      header: "Last booking",
      render: (c) => formatDate(lastBookingByClient.get(c.id) ?? null),
    },
    {
      key: "activity",
      header: "Current activity",
      render: (c) => {
        const upcoming = upcomingByClient.get(c.id);
        if (upcoming) {
          return (
            <span className="agent-dash__activity">
              Upcoming trip {formatDate(upcoming.checkInDate ?? upcoming.departureDate)}
            </span>
          );
        }
        const last = lastBookingByClient.get(c.id);
        return (
          <span className="agent-dash__activity">
            {last ? `Last booking ${formatDate(last)}` : "No bookings yet"}
          </span>
        );
      },
    },
  ];

  if (error) {
    return (
      <>
        <AdminPageHeader title="Dashboard" description="Your travel agency overview." />
        <AdminError message={error} onRetry={() => void load()} />
      </>
    );
  }

  if (clients === null || bookings === null) {
    return <Spinner label="Loading dashboard…" />;
  }

  const detailOrder = detail ? orderByBooking.get(detail.id) : undefined;

  return (
    <>
      <AdminPageHeader
        title={`Welcome back, ${user?.firstName ?? "Agent"}`}
        description="Overview of your clients, bookings, orders and upcoming trips."
      />

      <div className="agent-dash__quick-actions">
        <Button size="sm" onClick={() => setRegisterOpen(true)}>
          + Add New Client
        </Button>
        <Link to="/agent/clients" className="btn btn--secondary btn--sm">
          Find Existing Client
        </Link>
        <Button size="sm" variant="secondary" onClick={() => setBookingOpen(true)}>
          Create Booking
        </Button>
        <Link to="/agent/explore" className="btn btn--secondary btn--sm">
          Explore Hotels
        </Link>
        <Link to="/agent/orders" className="btn btn--secondary btn--sm">
          View All Orders
        </Link>
      </div>

      <div className="admin-grid admin-grid--stats">
        <StatCard label="Total Clients" value={stats.totalClients} hint="Registered clients" accent="blue" />
        <StatCard label="Active Clients" value={stats.activeClients} hint="With active or upcoming trips" />
        <StatCard label="Active Bookings" value={stats.activeBookings} hint="Current reservations" accent="green" />
        <StatCard label="Pending Bookings" value={stats.pendingBookings} hint="Awaiting confirmation" accent="amber" />
        <StatCard label="Upcoming Trips" value={stats.upcomingTrips} hint="Future departures" />
        <StatCard label="Completed Trips" value={stats.completedTrips} hint="Finished bookings" />
        <StatCard label="Total Orders" value={stats.totalOrders} hint="Payment records" />
        <StatCard label="Total Booking Value" value={formatPrice(stats.bookingValue)} hint="Non-cancelled bookings" accent="green" />
      </div>

      <div className="admin-grid admin-grid--2">
        <AdminCard>
          <h3 className="admin-card__title">Recent bookings</h3>
          <AdminTable
            columns={bookingColumns}
            rows={recentBookings}
            rowKey={(b) => b.id}
            emptyTitle="No bookings yet"
            emptyDescription="Bookings you create for your clients will appear here."
          />
          {bookings.length > 0 && (
            <p className="admin-muted" style={{ marginTop: 12 }}>
              <Link to="/agent/bookings">View all bookings</Link>
            </p>
          )}
        </AdminCard>

        <AdminCard>
          <h3 className="admin-card__title">Upcoming trips</h3>
          {upcomingTrips.length === 0 ? (
            <p className="admin-muted">No upcoming trips right now.</p>
          ) : (
            <ul className="agent-dash__trips">
              {upcomingTrips.map((b) => {
                const d = tripDate(b);
                return (
                  <li key={b.id}>
                    <button type="button" className="agent-dash__trip" onClick={() => setDetail(b)}>
                      <span className="agent-dash__trip-date">
                        <strong>{d ? d.getDate() : "—"}</strong>
                        <span>{d ? MONTHS[d.getMonth()] : ""}</span>
                      </span>
                      <span className="agent-dash__trip-body">
                        <strong>{clientName(b.userId)}</strong>
                        <span>
                          {bookingDestination(b, hotelsById)}
                          {b.hotelName ? ` · ${b.hotelName}` : ""}
                        </span>
                        <span>
                          {formatDate(b.checkInDate ?? b.departureDate)} →{" "}
                          {formatDate(b.checkOutDate ?? b.arrivalDate)}
                          {b.passengerCount ? ` · ${b.passengerCount} traveller${b.passengerCount === 1 ? "" : "s"}` : ""}
                        </span>
                      </span>
                      <BookingStatusBadge status={b.status} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </AdminCard>
      </div>

      <div className="admin-grid admin-grid--2">
        <AdminCard>
          <h3 className="admin-card__title">Recent clients</h3>
          <AdminTable
            columns={clientColumns}
            rows={recentClients}
            rowKey={(c) => c.id}
            emptyTitle="No clients yet"
            emptyDescription="Register your first client to start managing their bookings."
          />
          <p className="admin-muted" style={{ marginTop: 12 }}>
            <Link to="/agent/clients">View all clients</Link>
          </p>
        </AdminCard>

        <AdminCard>
          <h3 className="admin-card__title">Booking activity</h3>
          <BarChart data={bookingsPerMonth} height={160} />
          <div style={{ marginTop: 20 }}>
            <DonutChart segments={statusSegments} />
          </div>
        </AdminCard>
      </div>

      <RegisterClientModal
        open={registerOpen}
        onClose={() => setRegisterOpen(false)}
        onCreated={() => void load()}
      />
      <CreateBookingModal
        open={bookingOpen}
        onClose={() => setBookingOpen(false)}
        clients={clients}
        onCreated={() => void load()}
      />
      <BookingDetailModal
        booking={detail}
        clientName={detail ? clientName(detail.userId) : ""}
        destination={detail ? bookingDestination(detail, hotelsById) : ""}
        order={detailOrder}
        onClose={() => setDetail(null)}
      />
    </>
  );
};
