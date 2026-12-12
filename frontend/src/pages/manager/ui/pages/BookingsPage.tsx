import { useCallback, useEffect, useMemo, useState } from "react";
import { bookingApiClient } from "../../../../entities/booking/api/bookingApi";
import type { Booking, BookingStatus } from "../../../../entities/booking/model/types";
import { formatDate, formatDateTime, formatPrice } from "../../../../shared/lib/format";
import { errorMessage } from "../../../../shared/lib/error";
import { Badge } from "../../../../shared/ui/Badge";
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
  type Column,
} from "../../../admin/ui/components/AdminUI";

const STATUSES: BookingStatus[] = ["RESERVED", "PAID", "CONFIRMED", "COMPLETED", "CANCELLED"];
const NEXT_STATUSES: BookingStatus[] = ["CONFIRMED", "COMPLETED", "CANCELLED"];

export const ManagerBookingsPage = () => {
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [hotelFilter, setHotelFilter] = useState("ALL");
  const [detail, setDetail] = useState<Booking | null>(null);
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

  const hotels = useMemo(() => {
    const map = new Map<number | string, string>();
    for (const b of bookings ?? []) {
      if (b.bookingType === "HOTEL") map.set(b.hotelId ?? b.hotelName ?? "unknown", b.hotelName ?? `Hotel #${b.hotelId}`);
    }
    return [...map.entries()].map(([value, label]) => ({ value: String(value), label }));
  }, [bookings]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (bookings ?? []).filter((b) => {
      if (b.bookingType !== "HOTEL") return false;
      if (statusFilter !== "ALL" && b.status !== statusFilter) return false;
      if (hotelFilter !== "ALL" && String(b.hotelId ?? b.hotelName ?? "unknown") !== hotelFilter) return false;
      if (!q) return true;
      return (
        String(b.id).includes(q) ||
        String(b.userId).includes(q) ||
        (b.hotelName ?? "").toLowerCase().includes(q) ||
        (b.roomNumber ?? "").toLowerCase().includes(q)
      );
    });
  }, [bookings, search, statusFilter, hotelFilter]);

  const updateStatus = async (booking: Booking, status: BookingStatus) => {
    setBusyId(booking.id);
    setActionError(null);
    try {
      await bookingApiClient.updateBookingStatus(booking.id, status);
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
    { key: "hotel", header: "Hotel", render: (b) => b.hotelName ?? `#${b.hotelId ?? "—"}` },
    { key: "room", header: "Room", render: (b) => [b.roomType, b.roomNumber].filter(Boolean).join(" · ") || "—" },
    { key: "guest", header: "Guest ID", render: (b) => `#${b.userId}` },
    { key: "checkin", header: "Check-in", render: (b) => formatDate(b.checkInDate) },
    { key: "checkout", header: "Check-out", render: (b) => formatDate(b.checkOutDate) },
    { key: "price", header: "Price", render: (b) => formatPrice(b.price, b.currency ?? "USD") },
    { key: "status", header: "Status", render: (b) => <BookingStatusBadge status={b.status} /> },
    {
      key: "actions",
      header: "",
      className: "admin-table__actions",
      render: (b) => (
        <div className="admin-table__actions">
          <Button size="sm" variant="secondary" onClick={() => { setActionError(null); setDetail(b); }}>
            Details
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <AdminPageHeader title="Bookings" description="View and manage bookings for your assigned hotels." />

      {error && <AdminError message={error} onRetry={() => void load()} />}
      {!error && bookings === null && <Spinner label="Loading bookings…" />}

      {bookings !== null && (
        <>
          <AdminToolbar search={search} onSearch={setSearch} searchPlaceholder="Search bookings, guests, rooms…">
            <FilterSelect
              label="Hotel"
              value={hotelFilter}
              onChange={setHotelFilter}
              options={[{ value: "ALL", label: "All hotels" }, ...hotels]}
            />
            <FilterSelect
              label="Status"
              value={statusFilter}
              onChange={setStatusFilter}
              options={[{ value: "ALL", label: "All statuses" }, ...STATUSES.map((s) => ({ value: s, label: s }))]}
            />
          </AdminToolbar>
          <AdminTable columns={columns} rows={filtered} rowKey={(b) => b.id} emptyTitle="No bookings" emptyDescription="Bookings for your hotels will appear here." />
          <p className="admin-muted" style={{ marginTop: 12 }}>{filtered.length} hotel bookings</p>
        </>
      )}

      <Modal open={detail !== null} onClose={() => setDetail(null)} title={`Booking #${detail?.id ?? ""}`} wide>
        {detail && (
          <div className="admin-detail">
            <div className="admin-detail__row"><span>Hotel</span><strong>{detail.hotelName ?? `#${detail.hotelId ?? "—"}`}</strong></div>
            <div className="admin-detail__row"><span>Room</span><strong>{[detail.roomType, detail.roomNumber].filter(Boolean).join(" · ") || "—"}</strong></div>
            <div className="admin-detail__row"><span>Guest ID</span><strong>#{detail.userId}</strong></div>
            <div className="admin-detail__row"><span>Check-in</span><strong>{formatDateTime(detail.checkInDate)}</strong></div>
            <div className="admin-detail__row"><span>Check-out</span><strong>{formatDateTime(detail.checkOutDate)}</strong></div>
            <div className="admin-detail__row"><span>Guests</span><strong>{detail.passengerCount ?? "—"}</strong></div>
            <div className="admin-detail__row"><span>Price</span><strong>{formatPrice(detail.price, detail.currency ?? "USD")}</strong></div>
            <div className="admin-detail__row"><span>Status</span><BookingStatusBadge status={detail.status} /></div>
            <div className="admin-detail__row"><span>Booked</span><strong>{formatDateTime(detail.bookingDate ?? detail.createdAt)}</strong></div>
            {detail.specialRequests && <div className="admin-detail__row"><span>Requests</span><strong>{detail.specialRequests}</strong></div>}
            {actionError && <p className="admin-error-text">{actionError}</p>}
            {detail.status !== "CANCELLED" && detail.status !== "COMPLETED" && (
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 16 }}>
                {NEXT_STATUSES.filter((s) => s !== detail.status).map((s) => (
                  <Button
                    key={s}
                    size="sm"
                    variant={s === "CANCELLED" ? "danger" : "secondary"}
                    loading={busyId === detail.id}
                    onClick={() => void updateStatus(detail, s)}
                  >
                    Mark {s}
                  </Button>
                ))}
              </div>
            )}
            <Badge tone="gray" >Guest profile details are available on the Guests page.</Badge>
          </div>
        )}
      </Modal>
    </>
  );
};
