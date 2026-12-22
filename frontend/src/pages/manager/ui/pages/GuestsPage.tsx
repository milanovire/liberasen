import { useCallback, useEffect, useMemo, useState } from "react";
import { bookingApiClient } from "../../../../entities/booking/api/bookingApi";
import { userApiClient } from "../../../../entities/user/api/userApi";
import type { Booking } from "../../../../entities/booking/model/types";
import type { AdminUser } from "../../../../entities/user/model/types";
import { formatDate, formatDateTime, formatPrice } from "../../../../shared/lib/format";
import { errorMessage } from "../../../../shared/lib/error";
import { Avatar } from "../../../../shared/ui/Avatar";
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

interface GuestRow {
  user: AdminUser | null;
  userId: number;
  bookings: Booking[];
  spent: number;
  lastStay: string | null;
}

export const ManagerGuestsPage = () => {
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [guests, setGuests] = useState<Map<number, AdminUser>>(new Map());
  const [error, setError] = useState<string | null>(null);
  const [hotelFilter, setHotelFilter] = useState("ALL");
  const [selected, setSelected] = useState<GuestRow | null>(null);

  const load = useCallback(async () => {
    try {
      const all = await bookingApiClient.getAllBookings();
      const hotelBookings = all.filter((b) => b.bookingType === "HOTEL");
      setBookings(hotelBookings);
      const ids = [...new Set(hotelBookings.map((b) => b.userId))];
      const users = await Promise.all(ids.map((id) => userApiClient.getUserById(id).catch(() => null)));
      setGuests(new Map(users.filter((u): u is AdminUser => u !== null).map((u) => [u.id, u])));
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

  const rows = useMemo<GuestRow[]>(() => {
    const byUser = new Map<number, Booking[]>();
    for (const b of bookings ?? []) {
      if (hotelFilter !== "ALL" && String(b.hotelId ?? b.hotelName ?? "unknown") !== hotelFilter) continue;
      const list = byUser.get(b.userId) ?? [];
      list.push(b);
      byUser.set(b.userId, list);
    }
    return [...byUser.entries()].map(([userId, userBookings]) => {
      const active = userBookings.filter((b) => b.status !== "CANCELLED");
      const spent = active.reduce((s, b) => s + Number(b.price ?? 0), 0);
      const dates = userBookings.map((b) => b.checkInDate ?? b.createdAt).filter(Boolean) as string[];
      return {
        userId,
        user: guests.get(userId) ?? null,
        bookings: userBookings.sort((a, b) => String(b.checkInDate ?? "").localeCompare(String(a.checkInDate ?? ""))),
        spent,
        lastStay: dates.sort().length ? dates[dates.length - 1] : null,
      };
    });
  }, [bookings, guests, hotelFilter]);

  const columns: Column<GuestRow>[] = [
    {
      key: "guest",
      header: "Guest",
      render: (g) => (
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Avatar userId={g.userId} size={34} />
          <div>
            <strong>{g.user ? `${g.user.firstName} ${g.user.lastName}` : `User #${g.userId}`}</strong>
            <div className="admin-muted">{g.user?.email ?? "Profile unavailable"}</div>
          </div>
        </div>
      ),
    },
    { key: "bookings", header: "Bookings", render: (g) => g.bookings.length },
    { key: "spent", header: "Booking value", render: (g) => formatPrice(g.spent) },
    { key: "last", header: "Last stay", render: (g) => formatDate(g.lastStay) },
    {
      key: "actions",
      header: "",
      className: "admin-table__actions",
      render: (g) => (
        <button type="button" className="btn btn--secondary btn--sm" onClick={() => setSelected(g)}>
          History
        </button>
      ),
    },
  ];

  return (
    <>
      <AdminPageHeader title="Guests" description="Guests who booked your assigned hotels, with booking history." />

      {error && <AdminError message={error} onRetry={() => void load()} />}
      {!error && bookings === null && <Spinner label="Loading guests…" />}
      {bookings !== null && (
        <>
          <AdminToolbar>
            <FilterSelect
              label="Hotel"
              value={hotelFilter}
              onChange={setHotelFilter}
              options={[{ value: "ALL", label: "All hotels" }, ...hotels]}
            />
          </AdminToolbar>
          <AdminTable columns={columns} rows={rows} rowKey={(g) => g.userId} emptyTitle="No guests yet" emptyDescription="Guests appear after hotel bookings are created." />
        </>
      )}

      <Modal open={selected !== null} onClose={() => setSelected(null)} title={selected?.user ? `${selected.user.firstName} ${selected.user.lastName}` : `Guest #${selected?.userId ?? ""}`} wide>
        {selected && (
          <div>
            <div className="admin-detail" style={{ marginBottom: 16 }}>
              <div className="admin-detail__row"><span>Email</span><strong>{selected.user?.email ?? "—"}</strong></div>
              <div className="admin-detail__row"><span>Phone</span><strong>{selected.user?.phone ?? "—"}</strong></div>
              <div className="admin-detail__row"><span>Total bookings</span><strong>{selected.bookings.length}</strong></div>
              <div className="admin-detail__row"><span>Booking value</span><strong>{formatPrice(selected.spent)}</strong></div>
            </div>
            <AdminTable
              columns={[
                { key: "id", header: "Booking", render: (b: Booking) => `#${b.id}` },
                { key: "hotel", header: "Hotel", render: (b) => b.hotelName ?? "—" },
                { key: "dates", header: "Dates", render: (b) => `${formatDate(b.checkInDate)} → ${formatDate(b.checkOutDate)}` },
                { key: "price", header: "Price", render: (b) => formatPrice(b.price, b.currency ?? "USD") },
                { key: "status", header: "Status", render: (b) => <BookingStatusBadge status={b.status} /> },
                { key: "booked", header: "Booked", render: (b) => formatDateTime(b.bookingDate ?? b.createdAt) },
              ]}
              rows={selected.bookings}
              rowKey={(b) => b.id}
              emptyTitle="No bookings"
            />
          </div>
        )}
      </Modal>
    </>
  );
};
