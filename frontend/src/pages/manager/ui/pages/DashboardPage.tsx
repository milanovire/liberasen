import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { hotelApi } from "../../../../entities/hotel/api/hotelApi";
import { bookingApiClient } from "../../../../entities/booking/api/bookingApi";
import type { Booking } from "../../../../entities/booking/model/types";
import type { Hotel, Room } from "../../../../entities/hotel/model/types";
import { formatPrice } from "../../../../shared/lib/format";
import { errorMessage } from "../../../../shared/lib/error";
import { Button } from "../../../../shared/ui/Button";
import { Spinner } from "../../../../shared/ui/Spinner";
import {
  AdminCard,
  AdminError,
  AdminPageHeader,
  BarChart,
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

  const stats = useMemo(() => {
    if (!data) return null;
    const hotelIds = new Set(data.hotels.map((h) => h.id));
    const hotelBookings = data.bookings.filter(
      (b) => b.bookingType === "HOTEL" && (b.hotelId != null ? hotelIds.has(b.hotelId) : true),
    );
    const activeBookings = hotelBookings.filter((b) => b.status !== "CANCELLED");
    const revenue = activeBookings.reduce((sum, b) => sum + Number(b.price ?? 0), 0);
    const occupancy =
      data.rooms.length > 0
        ? Math.round((data.rooms.filter((r) => !r.isAvailable).length / data.rooms.length) * 100)
        : 0;
    return {
      hotels: data.hotels.length,
      pendingHotels: data.hotels.filter((h) => h.status === "DRAFT" || h.status === "REJECTED").length,
      rooms: data.rooms.length,
      bookings: hotelBookings.length,
      activeBookings: activeBookings.length,
      guests: new Set(hotelBookings.map((b) => b.userId)).size,
      revenue,
      occupancy,
    };
  }, [data]);

  const bookingTrend = useMemo(() => {
    if (!data) return [];
    const now = new Date();
    const keys: string[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      keys.push(`${d.getFullYear()}-${d.getMonth()}`);
    }
    const counts = new Map(keys.map((k) => [k, 0]));
    for (const b of data.bookings) {
      if (b.bookingType !== "HOTEL") continue;
      const k = monthKey(b.bookingDate ?? b.createdAt);
      if (k && counts.has(k)) counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    return keys.map((k) => ({ label: monthLabel(k), value: counts.get(k) ?? 0 }));
  }, [data]);

  const statusChart = useMemo(() => {
    if (!data) return [];
    const counts = new Map<string, number>();
    for (const b of data.bookings) {
      if (b.bookingType !== "HOTEL") continue;
      counts.set(b.status, (counts.get(b.status) ?? 0) + 1);
    }
    return [...counts.entries()].map(([label, value]) => ({ label, value }));
  }, [data]);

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
        <StatCard label="Rooms" value={stats.rooms} hint={`${stats.occupancy}% unavailable`} />
        <StatCard label="Bookings" value={stats.bookings} hint={`${stats.activeBookings} active`} />
        <StatCard label="Guests" value={stats.guests} hint="Unique guests" accent="green" />
        <StatCard label="Booking value" value={formatPrice(stats.revenue)} hint="Active hotel bookings" accent="green" />
      </div>

      <div className="admin-grid admin-grid--2">
        <AdminCard>
          <h3 className="admin-card__title">Bookings — last 6 months</h3>
          <LineChart data={bookingTrend} />
        </AdminCard>
        <AdminCard>
          <h3 className="admin-card__title">Bookings by status</h3>
          <BarChart data={statusChart} />
        </AdminCard>
        <AdminCard>
          <h3 className="admin-card__title">Hotel workflow</h3>
          <div className="admin-detail">
            {data.hotels.slice(0, 6).map((h) => (
              <div className="admin-detail__row" key={h.id}>
                <span>{h.name}</span>
                <strong>{h.status ?? "—"}</strong>
              </div>
            ))}
            {data.hotels.length === 0 && <p className="admin-muted">No hotels assigned yet.</p>}
          </div>
        </AdminCard>
      </div>
    </>
  );
};
