import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { hotelApi } from "../../../../entities/hotel/api/hotelApi";
import type { Hotel, Room } from "../../../../entities/hotel/model/types";
import type { Page } from "../../../../shared/api/types";
import { formatPrice } from "../../../../shared/lib/format";
import { errorMessage } from "../../../../shared/lib/error";
import { Button } from "../../../../shared/ui/Button";
import { Modal } from "../../../../shared/ui/Modal";
import { Spinner } from "../../../../shared/ui/Spinner";
import { Badge } from "../../../../shared/ui/Badge";
import {
  ActiveBadge,
  AdminError,
  AdminPageHeader,
  AdminTable,
  AdminToolbar,
  type Column,
} from "../components/AdminUI";

const PAGE_SIZE = 10;

export const AdminHotelsPage = () => {
  const [page, setPage] = useState<Page<Hotel> | null>(null);
  const [pageNum, setPageNum] = useState(0);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [searchParams] = useSearchParams();

  const [roomsHotel, setRoomsHotel] = useState<Hotel | null>(null);
  const [rooms, setRooms] = useState<Room[] | null>(null);

  const load = useCallback(async () => {
    try {
      const q = searchParams.get("q") ?? "";
      if (q) {
        const found = await hotelApi.searchHotelsByName(q).catch(() => [] as Hotel[]);
        setPage({
          content: found,
          totalElements: found.length,
          totalPages: 1,
          number: 0,
          size: found.length,
        });
      } else {
        setPage(await hotelApi.getAllHotelsAdmin({ page: pageNum, size: PAGE_SIZE }));
      }
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [pageNum, searchParams]);

  useEffect(() => {
    const q = searchParams.get("q");
    if (q) setSearch(q);
  }, [searchParams]);

  useEffect(() => {
    void load();
  }, [load]);

  const hotels = useMemo(() => page?.content ?? [], [page]);

  const loadRooms = useCallback(async (hotel: Hotel) => {
    setRoomsHotel(hotel);
    setRooms(null);
    try {
      setRooms(await hotelApi.getAllHotelRoomsAdmin(hotel.id));
    } catch {
      setRooms([]);
    }
  }, []);

  const columns: Column<Hotel>[] = [
    {
      key: "name",
      header: "Hotel",
      render: (h) => (
        <div>
          <strong>{h.name}</strong>
          <div className="admin-muted">{[h.city, h.country].filter(Boolean).join(", ")}</div>
        </div>
      ),
    },
    { key: "stars", header: "Stars", render: (h) => (h.starRating ? "★".repeat(h.starRating) : "—") },
    { key: "rating", header: "Rating", render: (h) => (h.rating != null ? h.rating.toFixed(1) : "—") },
    { key: "address", header: "Address", render: (h) => h.address ?? "—" },
    {
      key: "status",
      header: "Status",
      render: (h) => <ActiveBadge active={h.isActive ?? false} />,
    },
    {
      key: "actions",
      header: "",
      className: "admin-table__actions",
      render: (h) => (
        <div className="admin-table__actions">
          <Button size="sm" variant="secondary" onClick={() => void loadRooms(h)}>
            Rooms
          </Button>
        </div>
      ),
    },
  ];

  const roomColumns: Column<Room>[] = [
    { key: "number", header: "Room", render: (r) => <strong>{r.roomNumber}</strong> },
    { key: "type", header: "Type", render: (r) => r.roomType ?? "—" },
    {
      key: "price",
      header: "Price / night",
      render: (r) => formatPrice(r.pricePerNight, r.currency ?? "USD"),
    },
    { key: "occ", header: "Max occupancy", render: (r) => r.maxOccupancy ?? "—" },
    {
      key: "avail",
      header: "Availability",
      render: (r) => (
        <Badge tone={r.isAvailable ? "green" : "red"}>{r.isAvailable ? "Available" : "Unavailable"}</Badge>
      ),
    },
    {
      key: "hold",
      header: "Hold",
      render: (r) =>
        r.onHold ? <Badge tone="amber">On hold</Badge> : <span className="admin-muted">—</span>,
    },
  ];

  const totalPages = page?.totalPages ?? 0;

  return (
    <>
      <AdminPageHeader
        title="Hotel Management"
        description="View all hotels, their rooms and availability."
      />

      {error && <AdminError message={error} onRetry={() => void load()} />}
      {!error && page === null && <Spinner label="Loading hotels…" />}

      {page !== null && (
        <>
          <AdminToolbar search={search} onSearch={(v) => { setSearch(v); setPageNum(0); }} searchPlaceholder="Filter hotels by name on this page…" />
          <AdminTable
            columns={columns}
            rows={hotels.filter(
              (h) =>
                !search ||
                (h.name ?? "").toLowerCase().includes(search.toLowerCase()) ||
                (h.city ?? "").toLowerCase().includes(search.toLowerCase()),
            )}
            rowKey={(h) => h.id}
            emptyTitle="No hotels found"
          />
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 16 }}>
            <Button
              variant="secondary"
              size="sm"
              disabled={pageNum === 0}
              onClick={() => setPageNum((p) => Math.max(0, p - 1))}
            >
              ← Prev
            </Button>
            <span className="admin-muted">
              Page {pageNum + 1} of {Math.max(totalPages, 1)} · {page.totalElements} hotels
            </span>
            <Button
              variant="secondary"
              size="sm"
              disabled={pageNum + 1 >= totalPages}
              onClick={() => setPageNum((p) => p + 1)}
            >
              Next →
            </Button>
          </div>
        </>
      )}

      <Modal
        open={roomsHotel !== null}
        onClose={() => setRoomsHotel(null)}
        title={roomsHotel ? `Rooms — ${roomsHotel.name}` : "Rooms"}
        wide
      >
        {rooms === null ? (
          <Spinner label="Loading rooms…" />
        ) : (
          <AdminTable
            columns={roomColumns}
            rows={rooms}
            rowKey={(r) => r.id}
            emptyTitle="No rooms"
            emptyDescription="This hotel has no rooms yet."
          />
        )}
      </Modal>
    </>
  );
};
