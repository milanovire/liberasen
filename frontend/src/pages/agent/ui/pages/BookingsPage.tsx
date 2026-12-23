import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "../../../../features/auth/model/AuthContext";
import { bookingApiClient } from "../../../../entities/booking/api/bookingApi";
import { orderApiClient } from "../../../../entities/order/api/orderApi";
import { userApiClient } from "../../../../entities/user/api/userApi";
import type { Booking, BookingStatus } from "../../../../entities/booking/model/types";
import type { AdminUser } from "../../../../entities/user/model/types";
import type { Order } from "../../../../entities/order/model/types";
import { formatDate, formatDateTime, formatPrice } from "../../../../shared/lib/format";
import { errorMessage } from "../../../../shared/lib/error";
import { Button } from "../../../../shared/ui/Button";
import { Modal } from "../../../../shared/ui/Modal";
import { Spinner } from "../../../../shared/ui/Spinner";
import {
  AdminError,
  AdminPageHeader,
  AdminTable,
  AdminToolbar,
  BookingStatusBadge,
  FilterSelect,
  PaymentStatusBadge,
  type Column,
} from "../../../admin/ui/components/AdminUI";

const STATUSES: BookingStatus[] = ["RESERVED", "PAID", "CONFIRMED", "COMPLETED", "CANCELLED"];
const cancellable = (s: BookingStatus) => s === "RESERVED" || s === "PAID";

export const AgentBookingsPage = () => {
  const { user } = useAuth();
  const agentKey = user?.travelAgentId ?? user?.id ?? null;

  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [clients, setClients] = useState<AdminUser[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [detail, setDetail] = useState<Booking | null>(null);
  const [confirmCancel, setConfirmCancel] = useState<Booking | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [b, c, o] = await Promise.all([
        bookingApiClient.getTravelAgentBookings(),
        agentKey != null
          ? userApiClient.getClientsByTravelAgent(agentKey).catch(() => [] as AdminUser[])
          : Promise.resolve([] as AdminUser[]),
        orderApiClient.getMyOrders().catch(() => [] as Order[]),
      ]);
      setBookings(b);
      setClients(c);
      setOrders(o);
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [agentKey]);

  useEffect(() => {
    void load();
  }, [load]);

  const clientName = useMemo(() => {
    const map = new Map(clients.map((c) => [c.id, `${c.firstName} ${c.lastName}`]));
    return (userId: number) => map.get(userId) ?? `#${userId}`;
  }, [clients]);

  const orderByBooking = useMemo(
    () => new Map(orders.map((o) => [o.bookingId, o])),
    [orders],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (bookings ?? []).filter((b) => {
      if (statusFilter !== "ALL" && b.status !== statusFilter) return false;
      if (!q) return true;
      return (
        String(b.id).includes(q) ||
        clientName(b.userId).toLowerCase().includes(q) ||
        (b.hotelName ?? "").toLowerCase().includes(q) ||
        (b.flightNumber ?? "").toLowerCase().includes(q) ||
        (b.airline ?? "").toLowerCase().includes(q)
      );
    });
  }, [bookings, search, statusFilter, clientName]);

  const doCancel = async () => {
    if (!confirmCancel) return;
    setBusyId(confirmCancel.id);
    setActionError(null);
    try {
      await bookingApiClient.cancelTravelAgentBooking(confirmCancel.id);
      setConfirmCancel(null);
      setDetail(null);
      await load();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const columns: Column<Booking>[] = [
    { key: "id", header: "Booking", render: (b) => <strong>#{b.id}</strong> },
    { key: "client", header: "Client", render: (b) => clientName(b.userId) },
    {
      key: "service",
      header: "Service",
      render: (b) =>
        b.bookingType === "HOTEL"
          ? (b.hotelName ?? `Hotel #${b.hotelId ?? "—"}`)
          : b.bookingType === "FLIGHT"
            ? `${b.airline ?? "Flight"} ${b.flightNumber ?? ""}`.trim()
            : "Taxi",
    },
    {
      key: "dates",
      header: "Dates",
      render: (b) =>
        b.bookingType === "HOTEL"
          ? `${formatDate(b.checkInDate)} → ${formatDate(b.checkOutDate)}`
          : `${formatDate(b.departureDate)} → ${formatDate(b.arrivalDate)}`,
    },
    { key: "price", header: "Price", render: (b) => formatPrice(b.price, b.currency ?? "USD") },
    { key: "status", header: "Status", render: (b) => <BookingStatusBadge status={b.status} /> },
    {
      key: "payment",
      header: "Payment",
      render: (b) => {
        const order = orderByBooking.get(b.id);
        return order ? <PaymentStatusBadge status={order.paymentStatus} /> : <span className="admin-muted">—</span>;
      },
    },
    {
      key: "actions",
      header: "",
      className: "admin-table__actions",
      render: (b) => (
        <div className="admin-table__actions">
          <Button size="sm" variant="secondary" onClick={() => { setActionError(null); setDetail(b); }}>
            Details
          </Button>
          {cancellable(b.status) && (
            <Button size="sm" variant="danger" onClick={() => { setActionError(null); setConfirmCancel(b); }}>
              Cancel
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <AdminPageHeader
        title="Bookings"
        description="All bookings created under your agency."
      />

      {error && <AdminError message={error} onRetry={() => void load()} />}
      {!error && bookings === null && <Spinner label="Loading bookings…" />}

      {bookings !== null && (
        <>
          <AdminToolbar search={search} onSearch={setSearch} searchPlaceholder="Search bookings or clients…">
            <FilterSelect
              label="Status"
              value={statusFilter}
              onChange={setStatusFilter}
              options={[{ value: "ALL", label: "All statuses" }, ...STATUSES.map((s) => ({ value: s, label: s }))]}
            />
          </AdminToolbar>
          <AdminTable
            columns={columns}
            rows={filtered}
            rowKey={(b) => b.id}
            emptyTitle="No bookings"
            emptyDescription="Bookings you make for clients will appear here."
          />
          <p className="admin-muted" style={{ marginTop: 12 }}>
            {filtered.length} booking{filtered.length === 1 ? "" : "s"}
          </p>
        </>
      )}

      <Modal open={detail !== null} onClose={() => setDetail(null)} title={`Booking #${detail?.id ?? ""}`} wide>
        {detail && (
          <div className="admin-detail">
            <div className="admin-detail__row"><span>Client</span><strong>{clientName(detail.userId)}</strong></div>
            <div className="admin-detail__row"><span>Type</span><strong>{detail.bookingType}</strong></div>
            {detail.bookingType === "HOTEL" && (
              <>
                <div className="admin-detail__row"><span>Hotel</span><strong>{detail.hotelName ?? `#${detail.hotelId ?? "—"}`}</strong></div>
                <div className="admin-detail__row"><span>Room</span><strong>{[detail.roomType, detail.roomNumber].filter(Boolean).join(" · ") || "—"}</strong></div>
                <div className="admin-detail__row"><span>Check-in</span><strong>{formatDateTime(detail.checkInDate)}</strong></div>
                <div className="admin-detail__row"><span>Check-out</span><strong>{formatDateTime(detail.checkOutDate)}</strong></div>
              </>
            )}
            {detail.bookingType === "FLIGHT" && (
              <>
                <div className="admin-detail__row"><span>Flight</span><strong>{[detail.airline, detail.flightNumber].filter(Boolean).join(" ") || "—"}</strong></div>
                <div className="admin-detail__row"><span>Route</span><strong>{[detail.originCity, detail.destinationCity].filter(Boolean).join(" → ") || "—"}</strong></div>
                <div className="admin-detail__row"><span>Departure</span><strong>{formatDateTime(detail.departureDate)}</strong></div>
                <div className="admin-detail__row"><span>Arrival</span><strong>{formatDateTime(detail.arrivalDate)}</strong></div>
              </>
            )}
            {detail.bookingType === "TAXI" && (
              <>
                <div className="admin-detail__row"><span>Pickup</span><strong>{detail.taxiPickupAddress ?? "—"}</strong></div>
                <div className="admin-detail__row"><span>Destination</span><strong>{detail.taxiDestinationAddress ?? "—"}</strong></div>
              </>
            )}
            <div className="admin-detail__row"><span>Guests</span><strong>{detail.passengerCount ?? "—"}</strong></div>
            <div className="admin-detail__row"><span>Price</span><strong>{formatPrice(detail.price, detail.currency ?? "USD")}</strong></div>
            <div className="admin-detail__row"><span>Status</span><BookingStatusBadge status={detail.status} /></div>
            {orderByBooking.get(detail.id) && (
              <div className="admin-detail__row">
                <span>Payment</span>
                <PaymentStatusBadge status={orderByBooking.get(detail.id)!.paymentStatus} />
              </div>
            )}
            <div className="admin-detail__row"><span>Booked</span><strong>{formatDateTime(detail.bookingDate ?? detail.createdAt)}</strong></div>
            {detail.specialRequests && <div className="admin-detail__row"><span>Requests</span><strong>{detail.specialRequests}</strong></div>}
            {actionError && <p className="admin-error-text">{actionError}</p>}
            {cancellable(detail.status) && (
              <div style={{ marginTop: 16 }}>
                <Button
                  size="sm"
                  variant="danger"
                  loading={busyId === detail.id}
                  onClick={() => setConfirmCancel(detail)}
                >
                  Cancel booking
                </Button>
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal open={confirmCancel !== null} onClose={() => setConfirmCancel(null)} title="Cancel booking">
        {confirmCancel && (
          <div>
            <p>
              Cancel booking <strong>#{confirmCancel.id}</strong> for{" "}
              <strong>{clientName(confirmCancel.userId)}</strong>? This action cannot be undone.
            </p>
            {actionError && <p className="admin-error-text">{actionError}</p>}
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 16 }}>
              <Button variant="ghost" onClick={() => setConfirmCancel(null)}>
                Keep booking
              </Button>
              <Button variant="danger" loading={busyId === confirmCancel.id} onClick={() => void doCancel()}>
                Yes, cancel
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
};
