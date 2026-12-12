import { useCallback, useEffect, useMemo, useState } from "react";
import { userApiClient } from "../../../../entities/user/api/userApi";
import { bookingApiClient } from "../../../../entities/booking/api/bookingApi";
import { orderApiClient } from "../../../../entities/order/api/orderApi";
import type { AdminUser } from "../../../../entities/user/model/types";
import type { Booking } from "../../../../entities/booking/model/types";
import type { Order } from "../../../../entities/order/model/types";
import { formatDate, formatPrice } from "../../../../shared/lib/format";
import { errorMessage } from "../../../../shared/lib/error";
import { Button } from "../../../../shared/ui/Button";
import { Modal } from "../../../../shared/ui/Modal";
import { Spinner } from "../../../../shared/ui/Spinner";
import { Avatar } from "../../../../shared/ui/Avatar";
import {
  ActiveBadge,
  AdminError,
  AdminPageHeader,
  AdminTable,
  AdminToolbar,
  BookingStatusBadge,
  RoleBadge,
  StatCard,
  type Column,
} from "../components/AdminUI";

interface AgentStats {
  bookings: number;
  activeBookings: number;
  completedBookings: number;
  cancelledBookings: number;
  revenue: number;
}

export const AdminTravelAgentsPage = () => {
  const [agents, setAgents] = useState<AdminUser[] | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [detailTarget, setDetailTarget] = useState<AdminUser | null>(null);
  const [clients, setClients] = useState<AdminUser[] | null>(null);
  const [clientsError, setClientsError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [users, b, o] = await Promise.all([
        userApiClient.getAllUsers(),
        bookingApiClient.getAllBookings().catch(() => [] as Booking[]),
        orderApiClient.getAllOrders().catch(() => [] as Order[]),
      ]);
      setAgents(users.filter((u) => u.role === "TRAVEL_AGENT"));
      setBookings(b);
      setOrders(o);
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const bookingsByAgent = useMemo(() => {
    const map = new Map<number, Booking[]>();
    for (const b of bookings) {
      if (b.travelAgentId == null) continue;
      const list = map.get(b.travelAgentId) ?? [];
      list.push(b);
      map.set(b.travelAgentId, list);
    }
    return map;
  }, [bookings]);

  const orderByBooking = useMemo(() => {
    const map = new Map<number, Order>();
    for (const o of orders) {
      if (o.bookingId != null) map.set(o.bookingId, o);
    }
    return map;
  }, [orders]);

  const statsFor = useCallback(
    (agent: AdminUser): AgentStats => {
      const agentBookings = bookingsByAgent.get(agent.travelAgentId ?? agent.id) ?? [];
      const revenue = agentBookings.reduce((sum, b) => {
        const order = orderByBooking.get(b.id);
        return order?.paymentStatus === "COMPLETED" ? sum + Number(order.amount ?? b.price ?? 0) : sum;
      }, 0);
      return {
        bookings: agentBookings.length,
        activeBookings: agentBookings.filter((b) => b.status === "PAID" || b.status === "CONFIRMED" || b.status === "RESERVED").length,
        completedBookings: agentBookings.filter((b) => b.status === "COMPLETED").length,
        cancelledBookings: agentBookings.filter((b) => b.status === "CANCELLED").length,
        revenue,
      };
    },
    [bookingsByAgent, orderByBooking],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (agents ?? []).filter(
      (a) =>
        !q ||
        a.email.toLowerCase().includes(q) ||
        `${a.firstName} ${a.lastName}`.toLowerCase().includes(q),
    );
  }, [agents, search]);

  const totals = useMemo(() => {
    const all = agents ?? [];
    return {
      agents: all.length,
      bookings: all.reduce((s, a) => s + statsFor(a).bookings, 0),
      revenue: all.reduce((s, a) => s + statsFor(a).revenue, 0),
      active: all.filter((a) => a.enabled).length,
    };
  }, [agents, statsFor]);

  const openDetail = async (agent: AdminUser) => {
    setDetailTarget(agent);
    setClients(null);
    setClientsError(null);
    try {
      setClients(await userApiClient.getClientsByTravelAgent(agent.travelAgentId ?? agent.id));
    } catch (err) {
      setClientsError(errorMessage(err));
    }
  };

  const detailBookings = detailTarget
    ? bookingsByAgent.get(detailTarget.travelAgentId ?? detailTarget.id) ?? []
    : [];
  const detailStats = detailTarget ? statsFor(detailTarget) : null;

  const agentColumns: Column<AdminUser>[] = [
    {
      key: "agent",
      header: "Agent",
      render: (a) => (
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Avatar userId={a.id} size={34} />
          <div>
            <strong>{a.firstName} {a.lastName}</strong>
            <div className="admin-muted">Agent ID: #{a.travelAgentId ?? a.id}</div>
          </div>
        </div>
      ),
    },
    { key: "email", header: "Email", render: (a) => a.email },
    { key: "phone", header: "Phone", render: (a) => a.phone ?? "—" },
    { key: "role", header: "Role", render: (a) => <RoleBadge role={a.role} /> },
    {
      key: "bookings",
      header: "Bookings",
      render: (a) => statsFor(a).bookings,
    },
    {
      key: "revenue",
      header: "Revenue",
      render: (a) => formatPrice(statsFor(a).revenue),
    },
    { key: "status", header: "Status", render: (a) => <ActiveBadge active={a.enabled} /> },
    { key: "registered", header: "Registered", render: (a) => formatDate(a.createdAt) },
    {
      key: "actions",
      header: "",
      className: "admin-table__actions",
      render: (a) => (
        <div className="admin-table__actions">
          <Button size="sm" variant="secondary" onClick={() => void openDetail(a)}>
            Details
          </Button>
        </div>
      ),
    },
  ];

  const clientColumns: Column<AdminUser>[] = [
    {
      key: "client",
      header: "Client",
      render: (c) => (
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Avatar userId={c.id} size={34} />
          <div>
            <strong>{c.firstName} {c.lastName}</strong>
            <div className="admin-muted">#{c.id}</div>
          </div>
        </div>
      ),
    },
    { key: "email", header: "Email", render: (c) => c.email },
    { key: "phone", header: "Phone", render: (c) => c.phone ?? "—" },
    { key: "role", header: "Role", render: (c) => <RoleBadge role={c.role} /> },
    { key: "status", header: "Status", render: (c) => <ActiveBadge active={c.enabled} /> },
    { key: "registered", header: "Registered", render: (c) => formatDate(c.createdAt) },
  ];

  const bookingColumns: Column<Booking>[] = [
    { key: "id", header: "ID", render: (b) => `#${b.id}` },
    { key: "type", header: "Type", render: (b) => b.bookingType },
    {
      key: "details",
      header: "Details",
      render: (b) =>
        b.bookingType === "HOTEL"
          ? `${b.hotelName ?? ""} · ${b.roomType ?? ""}`.trim() || "—"
          : b.bookingType === "FLIGHT"
            ? `${b.flightNumber ?? ""} ${b.originCity ?? ""}→${b.destinationCity ?? ""}`.trim()
            : `${b.originCity ?? ""} → ${b.destinationCity ?? ""}`.trim() || "—",
    },
    { key: "client", header: "Client (user)", render: (b) => `#${b.userId}` },
    { key: "dates", header: "Dates", render: (b) => `${formatDate(b.checkInDate ?? b.departureDate)} – ${formatDate(b.checkOutDate ?? b.arrivalDate)}` },
    { key: "price", header: "Price", render: (b) => formatPrice(b.price, b.currency ?? "USD") },
    { key: "status", header: "Status", render: (b) => <BookingStatusBadge status={b.status} /> },
  ];

  return (
    <>
      <AdminPageHeader
        title="Travel Agent Management"
        description="View travel agents, their registered clients, bookings and performance."
      />

      {error && <AdminError message={error} onRetry={() => void load()} />}
      {!error && agents === null && <Spinner label="Loading travel agents…" />}

      {agents !== null && (
        <>
          <div className="admin-grid admin-grid--stats">
            <StatCard label="Travel agents" value={totals.agents} accent="blue" />
            <StatCard label="Agent bookings" value={totals.bookings} />
            <StatCard label="Agent revenue" value={formatPrice(totals.revenue)} accent="green" />
            <StatCard label="Active agents" value={totals.active} accent="green" />
          </div>

          <AdminToolbar search={search} onSearch={setSearch} searchPlaceholder="Search agents by name or email…" />

          <AdminTable
            columns={agentColumns}
            rows={filtered}
            rowKey={(a) => a.id}
            emptyTitle="No travel agents"
            emptyDescription="No users with the TRAVEL_AGENT role found."
          />
        </>
      )}

      <Modal
        open={detailTarget !== null}
        onClose={() => setDetailTarget(null)}
        title={detailTarget ? `${detailTarget.firstName} ${detailTarget.lastName}` : ""}
        wide
      >
        {detailTarget && detailStats && (
          <div>
            <p className="admin-muted" style={{ marginBottom: 16 }}>
              {detailTarget.email} · Agent #{detailTarget.travelAgentId ?? detailTarget.id}
            </p>
            <div className="admin-grid admin-grid--stats" style={{ marginBottom: 20 }}>
              <StatCard label="Total bookings" value={detailStats.bookings} />
              <StatCard label="Active" value={detailStats.activeBookings} accent="blue" />
              <StatCard label="Completed" value={detailStats.completedBookings} accent="green" />
              <StatCard label="Cancelled" value={detailStats.cancelledBookings} accent="red" />
              <StatCard label="Revenue" value={formatPrice(detailStats.revenue)} accent="green" />
            </div>

            <h4 style={{ margin: "18px 0 10px" }}>Registered clients</h4>
            {clientsError && <p className="admin-error-text">{clientsError}</p>}
            {clients === null ? (
              <Spinner label="Loading clients…" />
            ) : (
              <AdminTable
                columns={clientColumns}
                rows={clients}
                rowKey={(c) => c.id}
                emptyTitle="No clients"
                emptyDescription="This agent has no registered clients."
              />
            )}

            <h4 style={{ margin: "18px 0 10px" }}>Agent bookings ({detailBookings.length})</h4>
            <AdminTable
              columns={bookingColumns}
              rows={detailBookings}
              rowKey={(b) => b.id}
              emptyTitle="No bookings"
              emptyDescription="This agent has no bookings yet."
            />
          </div>
        )}
      </Modal>
    </>
  );
};
