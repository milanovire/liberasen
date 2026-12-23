import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../../../features/auth/model/AuthContext";
import { userApiClient } from "../../../../entities/user/api/userApi";
import { bookingApiClient } from "../../../../entities/booking/api/bookingApi";
import { orderApiClient } from "../../../../entities/order/api/orderApi";
import type { AdminUser } from "../../../../entities/user/model/types";
import type { Booking } from "../../../../entities/booking/model/types";
import type { Order } from "../../../../entities/order/model/types";
import { formatDate, formatPrice } from "../../../../shared/lib/format";
import { errorMessage } from "../../../../shared/lib/error";
import { Spinner } from "../../../../shared/ui/Spinner";
import {
  AdminCard,
  AdminError,
  AdminPageHeader,
  AdminTable,
  BookingStatusBadge,
  StatCard,
  type Column,
} from "../../../admin/ui/components/AdminUI";

export const AgentDashboardPage = () => {
  const { user } = useAuth();
  const agentKey = user?.travelAgentId ?? user?.id ?? null;

  const [clients, setClients] = useState<AdminUser[] | null>(null);
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState<string | null>(null);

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

  const stats = useMemo(() => {
    const list = bookings ?? [];
    const orderByBooking = new Map(orders.map((o) => [o.bookingId, o]));
    const revenue = list.reduce((sum, b) => {
      const order = orderByBooking.get(b.id);
      const paid = order?.paymentStatus === "COMPLETED";
      return paid ? sum + Number(order?.amount ?? b.price ?? 0) : sum;
    }, 0);
    return {
      clients: clients?.length ?? 0,
      bookings: list.length,
      active: list.filter((b) => b.status === "RESERVED" || b.status === "PAID" || b.status === "CONFIRMED").length,
      completed: list.filter((b) => b.status === "COMPLETED").length,
      revenue,
    };
  }, [clients, bookings, orders]);

  const recentBookings = useMemo(
    () =>
      [...(bookings ?? [])]
        .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""))
        .slice(0, 6),
    [bookings],
  );

  const bookingColumns: Column<Booking>[] = [
    { key: "id", header: "Booking", render: (b) => <strong>#{b.id}</strong> },
    {
      key: "client",
      header: "Client",
      render: (b) => {
        const c = clients?.find((x) => x.id === b.userId);
        return c ? `${c.firstName} ${c.lastName}` : `#${b.userId}`;
      },
    },
    { key: "hotel", header: "Hotel", render: (b) => b.hotelName ?? b.flightNumber ?? b.airline ?? "—" },
    { key: "dates", header: "Dates", render: (b) => `${formatDate(b.checkInDate)} → ${formatDate(b.checkOutDate)}` },
    { key: "price", header: "Price", render: (b) => formatPrice(b.price, b.currency ?? "USD") },
    { key: "status", header: "Status", render: (b) => <BookingStatusBadge status={b.status} /> },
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

  return (
    <>
      <AdminPageHeader
        title={`Welcome back, ${user?.firstName ?? "Agent"}`}
        description="Manage your clients, bookings and orders from one place."
        actions={
          <Link to="/agent/clients" className="btn btn--primary btn--sm">
            Add client
          </Link>
        }
      />

      <div className="admin-grid admin-grid--stats">
        <StatCard label="My Clients" value={stats.clients} hint="Registered clients" accent="blue" />
        <StatCard label="Bookings" value={stats.bookings} hint={`${stats.active} active`} accent="green" />
        <StatCard label="Completed" value={stats.completed} hint="Finished bookings" />
        <StatCard label="Revenue" value={formatPrice(stats.revenue)} hint="From paid orders" accent="amber" />
      </div>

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
            Showing {recentBookings.length} of {bookings.length} bookings ·{" "}
            <Link to="/agent/bookings">View all</Link>
          </p>
        )}
      </AdminCard>
    </>
  );
};
