import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { bookingApiClient } from "../../../../entities/booking/api/bookingApi";
import type { Booking, BookingStatus, BookingType } from "../../../../entities/booking/model/types";
import { formatDate, formatDateTime, formatPrice } from "../../../../shared/lib/format";
import { errorMessage } from "../../../../shared/lib/error";
import { Button } from "../../../../shared/ui/Button";
import { Modal } from "../../../../shared/ui/Modal";
import { Select } from "../../../../shared/ui/Input";
import { Spinner } from "../../../../shared/ui/Spinner";
import {
  AdminError,
  AdminPageHeader,
  AdminTable,
  AdminToolbar,
  BookingStatusBadge,
  FilterSelect,
  StatCard,
  type Column,
} from "../components/AdminUI";

const STATUSES: BookingStatus[] = ["RESERVED", "PAID", "CONFIRMED", "COMPLETED", "CANCELLED"];
const TYPES: BookingType[] = ["HOTEL", "FLIGHT", "TAXI"];

const bookingTitle = (b: Booking) =>
  b.bookingType === "HOTEL"
    ? `${b.hotelName ?? "Hotel"} · ${b.roomType ?? ""} ${b.roomNumber ?? ""}`.trim()
    : b.bookingType === "FLIGHT"
      ? `${b.flightNumber ?? "Flight"} · ${b.airline ?? ""}`.trim()
      : `${b.originCity ?? ""} → ${b.destinationCity ?? ""}`.trim();

export const AdminBookingsPage = () => {
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("q") ?? "");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [statusTarget, setStatusTarget] = useState<{ booking: Booking; status: BookingStatus } | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setBookings(await bookingApiClient.getAllBookings());
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (bookings ?? []).filter((b) => {
      if (statusFilter !== "ALL" && b.status !== statusFilter) return false;
      if (typeFilter !== "ALL" && b.bookingType !== typeFilter) return false;
      if (dateFrom) {
        const d = b.checkInDate ?? b.departureDate ?? b.bookingDate ?? b.createdAt;
        if (!d || new Date(d) < new Date(dateFrom)) return false;
      }
      if (dateTo) {
        const d = b.checkOutDate ?? b.arrivalDate ?? b.bookingDate ?? b.createdAt;
        if (!d || new Date(d) > new Date(dateTo + "T23:59:59")) return false;
      }
      if (!q) return true;
      return (
        String(b.id).includes(q) ||
        String(b.userId).includes(q) ||
        (b.hotelName ?? "").toLowerCase().includes(q) ||
        (b.flightNumber ?? "").toLowerCase().includes(q) ||
        (b.originCity ?? "").toLowerCase().includes(q) ||
        (b.destinationCity ?? "").toLowerCase().includes(q)
      );
    });
  }, [bookings, search, statusFilter, typeFilter, dateFrom, dateTo]);

  const stats = useMemo(() => {
    const all = bookings ?? [];
    return {
      total: all.length,
      reserved: all.filter((b) => b.status === "RESERVED").length,
      confirmed: all.filter((b) => b.status === "CONFIRMED" || b.status === "PAID").length,
      completed: all.filter((b) => b.status === "COMPLETED").length,
      cancelled: all.filter((b) => b.status === "CANCELLED").length,
      revenue: all
        .filter((b) => b.status !== "CANCELLED")
        .reduce((s, b) => s + Number(b.price ?? 0), 0),
    };
  }, [bookings]);

  const applyStatus = async () => {
    if (!statusTarget) return;
    setBusyId(statusTarget.booking.id);
    setActionError(null);
    try {
      await bookingApiClient.updateBookingStatus(statusTarget.booking.id, statusTarget.status);
      setStatusTarget(null);
      await load();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const doCancel = async () => {
    if (!cancelTarget) return;
    setBusyId(cancelTarget.id);
    setActionError(null);
    try {
      await bookingApiClient.cancelBooking(cancelTarget.id);
      setCancelTarget(null);
      await load();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const columns: Column<Booking>[] = [
    { key: "id", header: "ID", render: (b) => <strong>#{b.id}</strong> },
    { key: "type", header: "Type", render: (b) => b.bookingType },
    { key: "details", header: "Details", render: (b) => bookingTitle(b) || "—" },
    { key: "user", header: "User", render: (b) => `#${b.userId}` },
    {
      key: "agent",
      header: "Agent",
      render: (b) => (b.travelAgentId != null ? `#${b.travelAgentId}` : "—"),
    },
    { key: "dates", header: "Dates", render: (b) => `${formatDate(b.checkInDate ?? b.departureDate)} – ${formatDate(b.checkOutDate ?? b.arrivalDate)}` },
    {
      key: "price",
      header: "Price",
      render: (b) => formatPrice(b.price, b.currency ?? "USD"),
    },
    { key: "status", header: "Status", render: (b) => <BookingStatusBadge status={b.status} /> },
    { key: "created", header: "Created", render: (b) => formatDateTime(b.createdAt) },
    {
      key: "actions",
      header: "",
      className: "admin-table__actions",
      render: (b) => (
        <div className="admin-table__actions">
          <Select
            aria-label={`Set status for booking ${b.id}`}
            value={b.status}
            options={STATUSES.map((s) => ({ value: s, label: s }))}
            onChange={(e) => {
              const status = e.target.value as BookingStatus;
              if (status !== b.status) setStatusTarget({ booking: b, status });
            }}
          />
          {(b.status === "RESERVED" || b.status === "PAID" || b.status === "CONFIRMED") && (
            <Button size="sm" variant="danger" onClick={() => setCancelTarget(b)}>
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
        title="Booking Management"
        description="View and manage all system bookings across hotels, flights and taxis."
      />

      {error && <AdminError message={error} onRetry={() => void load()} />}
      {!error && bookings === null && <Spinner label="Loading bookings…" />}

      {bookings !== null && (
        <>
          <div className="admin-grid admin-grid--stats">
            <StatCard label="Total bookings" value={stats.total} />
            <StatCard label="Reserved" value={stats.reserved} accent="amber" />
            <StatCard label="Active (paid/confirmed)" value={stats.confirmed} accent="blue" />
            <StatCard label="Completed" value={stats.completed} accent="green" />
            <StatCard label="Cancelled" value={stats.cancelled} accent="red" />
            <StatCard label="Booking value" value={formatPrice(stats.revenue)} accent="green" />
          </div>

          <AdminToolbar
            search={search}
            onSearch={setSearch}
            searchPlaceholder="Search by ID, user, hotel, flight, city…"
          >
            <FilterSelect
              label="Status"
              value={statusFilter}
              onChange={setStatusFilter}
              options={[{ value: "ALL", label: "All statuses" }, ...STATUSES.map((s) => ({ value: s, label: s }))]}
            />
            <FilterSelect
              label="Type"
              value={typeFilter}
              onChange={setTypeFilter}
              options={[{ value: "ALL", label: "All types" }, ...TYPES.map((t) => ({ value: t, label: t }))]}
            />
            <input
              type="date"
              className="field__control field__control--input admin-toolbar__select"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="From date"
            />
            <input
              type="date"
              className="field__control field__control--input admin-toolbar__select"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              aria-label="To date"
            />
          </AdminToolbar>

          <AdminTable
            columns={columns}
            rows={filtered}
            rowKey={(b) => b.id}
            emptyTitle="No bookings found"
            emptyDescription="Try adjusting your filters."
          />
          <p className="admin-muted" style={{ marginTop: 12 }}>
            {filtered.length} of {bookings.length} bookings
          </p>
        </>
      )}

      <Modal open={statusTarget !== null} onClose={() => setStatusTarget(null)} title="Update booking status">
        {statusTarget && (
          <div>
            <p>
              Set booking <strong>#{statusTarget.booking.id}</strong> status from{" "}
              <strong>{statusTarget.booking.status}</strong> to <strong>{statusTarget.status}</strong>?
            </p>
            {actionError && <p className="admin-error-text">{actionError}</p>}
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 20 }}>
              <Button variant="ghost" onClick={() => setStatusTarget(null)}>Cancel</Button>
              <Button loading={busyId === statusTarget.booking.id} onClick={() => void applyStatus()}>
                Update status
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={cancelTarget !== null} onClose={() => setCancelTarget(null)} title="Cancel booking">
        {cancelTarget && (
          <div>
            <p>
              Cancel booking <strong>#{cancelTarget.id}</strong> ({bookingTitle(cancelTarget)})? This action cannot be undone.
            </p>
            {actionError && <p className="admin-error-text">{actionError}</p>}
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 20 }}>
              <Button variant="ghost" onClick={() => setCancelTarget(null)}>Keep booking</Button>
              <Button variant="danger" loading={busyId === cancelTarget.id} onClick={() => void doCancel()}>
                Yes, cancel
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
};
