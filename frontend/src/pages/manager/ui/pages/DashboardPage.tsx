import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { hotelApi } from "../../../../entities/hotel/api/hotelApi";
import { bookingApiClient } from "../../../../entities/booking/api/bookingApi";
import type { Booking, BookingStatus } from "../../../../entities/booking/model/types";
import type { Hotel, Room } from "../../../../entities/hotel/model/types";
import { formatDate, formatPrice } from "../../../../shared/lib/format";
import { errorMessage } from "../../../../shared/lib/error";
import { Button } from "../../../../shared/ui/Button";
import { Spinner } from "../../../../shared/ui/Spinner";
import {
  AdminCard,
  AdminError,
  AdminPageHeader,
  BarChart,
  BookingStatusBadge,
  LineChart,
  StatCard,
} from "../../../admin/ui/components/AdminUI";

interface DashboardData {
  hotels: Hotel[];
  bookings: Booking[];
  rooms: Room[];
}

const monthKey = (value: string | null) => {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.getFullYear()}-${d.getMonth()}`;
};

const monthLabel = (key: string) => {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m, 1).toLocaleDateString("en-US", { month: "short" });
};

const toDay = (value: string | null) => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : new Date(d.getFullYear(), d.getMonth(), d.getDate());
};

const OCCUPYING_STATUSES: BookingStatus[] = ["PAID", "CONFIRMED", "COMPLETED"];
const ACTIVE_STATUSES: BookingStatus[] = ["RESERVED", "PAID", "CONFIRMED", "COMPLETED"];

export const ManagerDashboardPage = () => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const hotels = await hotelApi.getMyHotels();
      const [bookings, roomLists] = await Promise.all([
        bookingApiClient.getAllBookings().catch(() => [] as Booking[]),
        Promise.all(hotels.map((h) => hotelApi.getAllHotelRoomsAdmin(h.id).catch(() => [] as Room[]))),
      ]);
      setData({ hotels, bookings, rooms: roomLists.flat() });
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const hotelBookings = useMemo(() => {
    if (!data) return [];
    const hotelIds = new Set(data.hotels.map((h) => h.id));
    const hotelNames = new Set(data.hotels.map((h) => h.name));
    return data.bookings.filter(
      (b) => b.bookingType === "HOTEL" && (b.hotelId != null ? hotelIds.has(b.hotelId) : hotelNames.has(b.hotelName ?? "")),
    );
  }, [data]);

  const stats = useMemo(() => {
    if (!data) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const in7 = new Date(today.getTime() + 7 * 86_400_000);

    const activeBookings = hotelBookings.filter((b) => b.status !== "CANCELLED");
    const revenue = activeBookings.reduce((sum, b) => sum + Number(b.price ?? 0), 0);

    const hotelNameById = new Map(data.hotels.map((h) => [h.id, h.name]));
    const roomHotelName = (room: Room) => hotelNameById.get(room.hotelId) ?? "";

    const occupying = hotelBookings.filter(
      (b) =>
        OCCUPYING_STATUSES.includes(b.status) &&
        b.roomNumber &&
        toDay(b.checkInDate) &&
        toDay(b.checkOutDate) &&
        toDay(b.checkInDate)! <= today &&
        toDay(b.checkOutDate)! > today,
    );
    const occupiedRoomKeys = new Set(occupying.map((b) => `${b.hotelName}|${b.roomNumber}`));

    let availableRooms = 0;
    let occupiedRooms = 0;
    for (const room of data.rooms) {
      const key = `${roomHotelName(room)}|${room.roomNumber}`;
      const isOccupied = occupiedRoomKeys.has(key) || room.isAvailable === false;
      if (isOccupied) occupiedRooms += 1;
      else availableRooms += 1;
    }

    const upcomingCheckIns = hotelBookings.filter((b) => {
      const d = toDay(b.checkInDate);
      return d && d >= today && d <= in7 && ACTIVE_STATUSES.includes(b.status);
    }).length;
    const upcomingCheckOuts = hotelBookings.filter((b) => {
      const d = toDay(b.checkOutDate);
      return d && d >= today && d <= in7 && ACTIVE_STATUSES.includes(b.status);
    }).length;

    return {
      hotels: data.hotels.length,
      pendingHotels: data.hotels.filter((h) => h.status === "DRAFT" || h.status === "REJECTED").length,
      rooms: data.rooms.length,
      availableRooms,
      occupiedRooms,
      bookings: hotelBookings.length,
      activeBookings: activeBookings.length,
      guests: new Set(hotelBookings.map((b) => b.userId)).size,
      revenue,
      upcomingCheckIns,
      upcomingCheckOuts,
    };
  }, [data, hotelBookings]);

  const recentBookings = useMemo(() => {
    return [...hotelBookings]
      .sort((a, b) => String(b.createdAt ?? b.bookingDate ?? "").localeCompare(String(a.createdAt ?? a.bookingDate ?? "")))
      .slice(0, 6);
  }, [hotelBookings]);

  const occupancyByHotel = useMemo(() => {
    if (!data) return [];
    const horizon = new Date();
    horizon.setDate(horizon.getDate() + 30);
    const horizonDay = new Date(horizon.getFullYear(), horizon.getMonth(), horizon.getDate());
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const roomsByHotel = new Map<number, number>();
    for (const r of data.rooms) roomsByHotel.set(r.hotelId, (roomsByHotel.get(r.hotelId) ?? 0) + 1);

    const bookedNights = new Map<number, number>();
    for (const b of hotelBookings) {
      if (!OCCUPYING_STATUSES.includes(b.status) || b.hotelId == null) continue;
      const ci = toDay(b.checkInDate);
      const co = toDay(b.checkOutDate);
      if (!ci || !co) continue;
      const start = ci < today ? today : ci;
      const end = co > horizonDay ? horizonDay : co;
      const nights = Math.max(0, Math.round((end.getTime() - start.getTime()) / 86_400_000));
      bookedNights.set(b.hotelId, (bookedNights.get(b.hotelId) ?? 0) + nights);
    }

    return data.hotels
      .map((h) => {
        const rooms = roomsByHotel.get(h.id) ?? 0;
        const available = rooms * 30;
        const pct = available > 0 ? Math.round(((bookedNights.get(h.id) ?? 0) / available) * 100) : 0;
        return { id: h.id, label: h.name, value: Math.min(100, pct), hasRooms: rooms > 0 };
      })
      .filter((r) => r.hasRooms)
      .map(({ label, value }) => ({ label, value }));
  }, [data, hotelBookings]);

  const bookingTrend = useMemo(() => {
    if (!data) return [];
    const now = new Date();
    const keys: string[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      keys.push(`${d.getFullYear()}-${d.getMonth()}`);
    }
    const counts = new Map(keys.map((k) => [k, 0]));
    for (const b of hotelBookings) {
      const k = monthKey(b.bookingDate ?? b.createdAt);
      if (k && counts.has(k)) counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    return keys.map((k) => ({ label: monthLabel(k), value: counts.get(k) ?? 0 }));
  }, [data, hotelBookings]);

  const statusChart = useMemo(() => {
    const counts = new Map<string, number>();
    for (const b of hotelBookings) {
      counts.set(b.status, (counts.get(b.status) ?? 0) + 1);
    }
    return [...counts.entries()].map(([label, value]) => ({ label, value }));
  }, [hotelBookings]);

  if (error) return <AdminError message={error} onRetry={() => void load()} />;
  if (!data || !stats) return <Spinner label="Loading manager dashboard…" />;

  return (
    <>
      <AdminPageHeader
        title="Manager Dashboard"
        description="Overview of your assigned hotels, rooms, bookings and guests."
        actions={
          <Link to="/manager/hotels">
            <Button size="sm">Manage hotels</Button>
          </Link>
        }
      />

      <div className="admin-grid admin-grid--stats">
        <StatCard label="Assigned hotels" value={stats.hotels} hint={`${stats.pendingHotels} need attention`} accent="blue" />
        <StatCard label="Rooms" value={stats.rooms} hint={`${stats.availableRooms} available · ${stats.occupiedRooms} occupied`} />
        <StatCard label="Bookings" value={stats.bookings} hint={`${stats.activeBookings} active`} />
        <StatCard label="Upcoming check-ins" value={stats.upcomingCheckIns} hint="Next 7 days" accent="green" />
        <StatCard label="Upcoming check-outs" value={stats.upcomingCheckOuts} hint="Next 7 days" />
        <StatCard label="Revenue" value={formatPrice(stats.revenue)} hint="Active hotel bookings" accent="green" />
      </div>

      <div className="admin-grid admin-grid--2">
        <AdminCard>
          <h3 className="admin-card__title">Occupancy — next 30 days by hotel</h3>
          {occupancyByHotel.length > 0 ? (
            <BarChart data={occupancyByHotel.map((r) => ({ ...r, label: `${r.label} (${r.value}%)` }))} />
          ) : (
            <p className="admin-muted">No rooms in assigned hotels yet.</p>
          )}
        </AdminCard>
        <AdminCard>
          <h3 className="admin-card__title">Bookings — last 6 months</h3>
          <LineChart data={bookingTrend} />
        </AdminCard>
        <AdminCard>
          <h3 className="admin-card__title">Bookings by status</h3>
          <BarChart data={statusChart} />
        </AdminCard>
        <AdminCard>
          <h3 className="admin-card__title">Recent bookings</h3>
          <div className="admin-detail">
            {recentBookings.map((b) => (
              <div className="admin-detail__row" key={b.id}>
                <span>
                  #{b.id} · {b.hotelName ?? "Hotel"} · {formatDate(b.checkInDate)} → {formatDate(b.checkOutDate)}
                </span>
                <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <strong>{formatPrice(b.price, b.currency ?? "USD")}</strong>
                  <BookingStatusBadge status={b.status} />
                </span>
              </div>
            ))}
            {recentBookings.length === 0 && <p className="admin-muted">No bookings yet.</p>}
          </div>
        </AdminCard>
      </div>
    </>
  );
};
