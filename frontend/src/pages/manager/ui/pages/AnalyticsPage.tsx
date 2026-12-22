import { useCallback, useEffect, useMemo, useState } from "react";
import { hotelApi } from "../../../../entities/hotel/api/hotelApi";
import { bookingApiClient } from "../../../../entities/booking/api/bookingApi";
import type { Booking } from "../../../../entities/booking/model/types";
import type { Hotel, Room } from "../../../../entities/hotel/model/types";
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
} from "../../../admin/ui/components/AdminUI";

const STATUS_COLORS: Record<string, string> = {
  RESERVED: "#e8b64c",
  PAID: "#347bd4",
  CONFIRMED: "#2f9e6e",
  COMPLETED: "#1f7a4d",
  CANCELLED: "#c96f6f",
};

const OCCUPYING = new Set(["PAID", "CONFIRMED", "COMPLETED"]);

const monthKey = (value: string | null) => {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.getFullYear()}-${d.getMonth()}`;
};

const monthLabel = (key: string) => {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m, 1).toLocaleDateString("en-US", { month: "short", year: "2-digit" });
};

const toDay = (value: string | null) => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : new Date(d.getFullYear(), d.getMonth(), d.getDate());
};

const nightsBetween = (a: string | null, b: string | null) => {
  const da = toDay(a);
  const db = toDay(b);
  if (!da || !db) return 0;
  return Math.max(0, Math.round((db.getTime() - da.getTime()) / 86_400_000));
};

const overlapNights = (checkIn: string | null, checkOut: string | null, from: Date, to: Date) => {
  const ci = toDay(checkIn);
  const co = toDay(checkOut);
  if (!ci || !co) return 0;
  const start = ci < from ? from : ci;
  const end = co > to ? to : co;
  return Math.max(0, Math.round((end.getTime() - start.getTime()) / 86_400_000));
};

export const ManagerAnalyticsPage = () => {
  const [hotels, setHotels] = useState<Hotel[] | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const h = await hotelApi.getMyHotels();
      const [b, roomLists] = await Promise.all([
        bookingApiClient.getAllBookings().catch(() => [] as Booking[]),
        Promise.all(h.map((hotel) => hotelApi.getAllHotelRoomsAdmin(hotel.id).catch(() => [] as Room[]))),
      ]);
      setHotels(h);
      setBookings(b.filter((x) => x.bookingType === "HOTEL"));
      setRooms(roomLists.flat());
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const hotelBookings = useMemo(() => {
    const ids = new Set((hotels ?? []).map((h) => h.id));
    const names = new Set((hotels ?? []).map((h) => h.name));
    return bookings.filter((b) => (b.hotelId != null ? ids.has(b.hotelId) : names.has(b.hotelName ?? "")));
  }, [bookings, hotels]);

  const monthly = useMemo(() => {
    const now = new Date();
    const keys: string[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      keys.push(`${d.getFullYear()}-${d.getMonth()}`);
    }
    const bookingsByMonth = new Map(keys.map((k) => [k, 0]));
    const revenueByMonth = new Map(keys.map((k) => [k, 0]));
    for (const b of hotelBookings) {
      const bk = monthKey(b.bookingDate ?? b.createdAt);
      if (bk && bookingsByMonth.has(bk)) bookingsByMonth.set(bk, (bookingsByMonth.get(bk) ?? 0) + 1);
      if (b.status !== "CANCELLED") {
        const rk = monthKey(b.checkInDate ?? b.createdAt);
        if (rk && revenueByMonth.has(rk)) revenueByMonth.set(rk, (revenueByMonth.get(rk) ?? 0) + Number(b.price ?? 0));
      }
    }
    return {
      bookings: keys.map((k) => ({ label: monthLabel(k), value: bookingsByMonth.get(k) ?? 0 })),
      revenue: keys.map((k) => ({ label: monthLabel(k), value: Math.round((revenueByMonth.get(k) ?? 0) * 100) / 100 })),
    };
  }, [hotelBookings]);

  const statusSegments = useMemo(() => {
    const counts = new Map<string, number>();
    for (const b of hotelBookings) counts.set(b.status, (counts.get(b.status) ?? 0) + 1);
    return [...counts.entries()].map(([label, value]) => ({ label, value, color: STATUS_COLORS[label] ?? "#6197df" }));
  }, [hotelBookings]);

  const hotelPerformance = useMemo(() => {
    const byHotel = new Map<string, { bookings: number; revenue: number }>();
    for (const b of hotelBookings) {
      const key = b.hotelName ?? `Hotel #${b.hotelId ?? "unknown"}`;
      const row = byHotel.get(key) ?? { bookings: 0, revenue: 0 };
      row.bookings += 1;
      if (b.status !== "CANCELLED") row.revenue += Number(b.price ?? 0);
      byHotel.set(key, row);
    }
    return [...byHotel.entries()]
      .sort((a, b) => b[1].revenue - a[1].revenue)
      .slice(0, 8)
      .map(([label, v]) => ({ label, value: Math.round(v.revenue) }));
  }, [hotelBookings]);

  const popularRoomTypes = useMemo(() => {
    const counts = new Map<string, number>();
    for (const b of hotelBookings) {
      if (!OCCUPYING.has(b.status)) continue;
      const type = b.roomType ?? "Other";
      counts.set(type, (counts.get(type) ?? 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([label, value]) => ({ label, value }));
  }, [hotelBookings]);

  const roomTypeSupply = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of rooms) counts.set(r.roomType ?? "Other", (counts.get(r.roomType ?? "Other") ?? 0) + 1);
    return [...counts.entries()].map(([label, value]) => ({ label, value }));
  }, [rooms]);

  const kpis = useMemo(() => {
    const active = hotelBookings.filter((b) => b.status !== "CANCELLED");
    const revenue = active.reduce((s, b) => s + Number(b.price ?? 0), 0);
    const roomNights = active
      .filter((b) => OCCUPYING.has(b.status))
      .reduce((s, b) => s + nightsBetween(b.checkInDate, b.checkOutDate), 0);
    const adr = roomNights > 0 ? revenue / roomNights : 0;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const windowEnd = new Date(today.getTime() + 30 * 86_400_000);
    const occupying = hotelBookings.filter((b) => OCCUPYING.has(b.status));
    const bookedNights30 = occupying.reduce(
      (s, b) => s + overlapNights(b.checkInDate, b.checkOutDate, today, windowEnd),
      0,
    );
    const revenue30 = occupying
      .filter((b) => {
        const d = toDay(b.checkInDate);
        return d && d >= today && d <= windowEnd;
      })
      .reduce((s, b) => s + Number(b.price ?? 0), 0);
    const availableRoomNights = rooms.length * 30;
    const occupancyRate = availableRoomNights > 0 ? (bookedNights30 / availableRoomNights) * 100 : 0;
    const revpar = availableRoomNights > 0 ? revenue30 / availableRoomNights : 0;

    const cancellationRate = hotelBookings.length
      ? Math.round((hotelBookings.filter((b) => b.status === "CANCELLED").length / hotelBookings.length) * 100)
      : 0;
    return {
      revenue,
      avgBooking: active.length ? revenue / active.length : 0,
      adr,
      revpar,
      occupancyRate,
      cancellationRate,
      guests: new Set(hotelBookings.map((b) => b.userId)).size,
    };
  }, [hotelBookings, rooms]);

  if (error) return <AdminError message={error} onRetry={() => void load()} />;
  if (hotels === null) return <Spinner label="Building analytics…" />;

  return (
    <>
      <AdminPageHeader title="Analytics" description="Booking, revenue, occupancy and guest analytics for your hotels." />

      <div className="admin-grid admin-grid--stats">
        <StatCard label="Total revenue" value={formatPrice(kpis.revenue)} accent="green" />
        <StatCard label="Occupancy rate" value={`${kpis.occupancyRate.toFixed(1)}%`} hint="Next 30 days" accent="blue" />
        <StatCard label="ADR" value={formatPrice(kpis.adr)} hint="Avg. daily rate" />
        <StatCard label="RevPAR" value={formatPrice(kpis.revpar)} hint="Revenue per available room" />
        <StatCard label="Cancellation rate" value={`${kpis.cancellationRate}%`} hint="Cancelled / all bookings" accent={kpis.cancellationRate > 20 ? "red" : "amber"} />
        <StatCard label="Unique guests" value={kpis.guests} />
      </div>

      <div className="admin-grid admin-grid--2">
        <AdminCard><h3 className="admin-card__title">Bookings per month</h3><LineChart data={monthly.bookings} /></AdminCard>
        <AdminCard><h3 className="admin-card__title">Revenue per month</h3><LineChart data={monthly.revenue} /></AdminCard>
        <AdminCard><h3 className="admin-card__title">Bookings by status</h3><DonutChart segments={statusSegments} /></AdminCard>
        <AdminCard><h3 className="admin-card__title">Revenue by hotel</h3><BarChart data={hotelPerformance} /></AdminCard>
        <AdminCard><h3 className="admin-card__title">Popular room categories</h3><BarChart data={popularRoomTypes} /></AdminCard>
        <AdminCard><h3 className="admin-card__title">Room inventory by type</h3><BarChart data={roomTypeSupply} /></AdminCard>
      </div>
    </>
  );
};
