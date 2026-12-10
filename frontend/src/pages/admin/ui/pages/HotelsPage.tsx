import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { hotelApi } from "../../../../entities/hotel/api/hotelApi";
import type { Hotel, HotelPayload, Room, RoomPayload } from "../../../../entities/hotel/model/types";
import type { Page } from "../../../../shared/api/types";
import { formatPrice } from "../../../../shared/lib/format";
import { errorMessage } from "../../../../shared/lib/error";
import { Button } from "../../../../shared/ui/Button";
import { Input, Select, Textarea } from "../../../../shared/ui/Input";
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

const emptyHotel: HotelPayload = {
  name: "",
  address: "",
  city: "",
  country: "",
  description: "",
  starRating: 3,
  rating: 0,
  amenities: "",
  photos: "",
};

const emptyRoom: RoomPayload = {
  roomType: "",
  roomNumber: "",
  pricePerNight: 0,
  currency: "USD",
  maxOccupancy: 2,
  description: "",
  amenities: "",
  photos: "",
};

export const AdminHotelsPage = () => {
  const [page, setPage] = useState<Page<Hotel> | null>(null);
  const [pageNum, setPageNum] = useState(0);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [searchParams] = useSearchParams();

  const [hotelModal, setHotelModal] = useState<{ open: boolean; hotel: Hotel | null }>({ open: false, hotel: null });
  const [hotelForm, setHotelForm] = useState<HotelPayload>(emptyHotel);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<Hotel | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [roomsHotel, setRoomsHotel] = useState<Hotel | null>(null);
  const [rooms, setRooms] = useState<Room[] | null>(null);
  const [roomModal, setRoomModal] = useState<{ open: boolean; room: Room | null }>({ open: false, room: null });
  const [roomForm, setRoomForm] = useState<RoomPayload>(emptyRoom);
  const [roomSaving, setRoomSaving] = useState(false);
  const [roomError, setRoomError] = useState<string | null>(null);
  const [deleteRoomTarget, setDeleteRoomTarget] = useState<Room | null>(null);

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

  const openCreate = () => {
    setHotelForm(emptyHotel);
    setFormError(null);
    setHotelModal({ open: true, hotel: null });
  };

  const openEdit = (hotel: Hotel) => {
    setHotelForm({
      name: hotel.name ?? "",
      address: hotel.address ?? "",
      city: hotel.city ?? "",
      country: hotel.country ?? "",
      description: hotel.description ?? "",
      starRating: hotel.starRating ?? 3,
      rating: hotel.rating ?? 0,
      amenities: hotel.amenities ?? "",
      photos: hotel.photos ?? "",
      isActive: hotel.isActive ?? true,
    });
    setFormError(null);
    setHotelModal({ open: true, hotel });
  };

  const saveHotel = async () => {
    setSaving(true);
    setFormError(null);
    try {
      if (hotelModal.hotel) {
        await hotelApi.updateHotel(hotelModal.hotel.id, hotelForm);
      } else {
        await hotelApi.createHotel(hotelForm);
      }
      setHotelModal({ open: false, hotel: null });
      await load();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const doDeleteHotel = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await hotelApi.deleteHotel(deleteTarget.id);
      setDeleteTarget(null);
      await load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const loadRooms = useCallback(async (hotel: Hotel) => {
    setRoomsHotel(hotel);
    setRooms(null);
    try {
      setRooms(await hotelApi.getAllHotelRoomsAdmin(hotel.id));
    } catch {
      setRooms([]);
    }
  }, []);

  const openCreateRoom = () => {
    setRoomForm({ ...emptyRoom, hotelId: roomsHotel?.id });
    setRoomError(null);
    setRoomModal({ open: true, room: null });
  };

  const openEditRoom = (room: Room) => {
    setRoomForm({
      roomType: room.roomType ?? "",
      roomNumber: room.roomNumber ?? "",
      pricePerNight: Number(room.pricePerNight ?? 0),
      currency: room.currency ?? "USD",
      maxOccupancy: room.maxOccupancy ?? 2,
      description: room.description ?? "",
      amenities: room.amenities ?? "",
      photos: room.photos ?? "",
      isAvailable: room.isAvailable ?? true,
    });
    setRoomError(null);
    setRoomModal({ open: true, room });
  };

  const saveRoom = async () => {
    if (!roomsHotel) return;
    setRoomSaving(true);
    setRoomError(null);
    try {
      const payload = { ...roomForm, hotelId: roomsHotel.id };
      if (roomModal.room) {
        await hotelApi.updateRoom(roomModal.room.id, payload);
      } else {
        await hotelApi.createRoom(payload);
      }
      setRoomModal({ open: false, room: null });
      setRooms(await hotelApi.getAllHotelRoomsAdmin(roomsHotel.id));
    } catch (err) {
      setRoomError(errorMessage(err));
    } finally {
      setRoomSaving(false);
    }
  };

  const doDeleteRoom = async () => {
    if (!deleteRoomTarget || !roomsHotel) return;
    try {
      await hotelApi.deleteRoom(deleteRoomTarget.id);
      setDeleteRoomTarget(null);
      setRooms(await hotelApi.getAllHotelRoomsAdmin(roomsHotel.id));
    } catch (err) {
      setRoomError(errorMessage(err));
    }
  };

  const toggleRoomAvailability = async (room: Room) => {
    if (!roomsHotel) return;
    try {
      await hotelApi.updateRoom(room.id, {
        roomType: room.roomType ?? "",
        roomNumber: room.roomNumber ?? "",
        pricePerNight: Number(room.pricePerNight ?? 0),
        currency: room.currency ?? "USD",
        maxOccupancy: room.maxOccupancy ?? 1,
        isAvailable: !(room.isAvailable ?? true),
      });
      setRooms(await hotelApi.getAllHotelRoomsAdmin(roomsHotel.id));
    } catch (err) {
      setRoomError(errorMessage(err));
    }
  };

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
          <Button size="sm" variant="secondary" onClick={() => openEdit(h)}>
            Edit
          </Button>
          <Button size="sm" variant="danger" onClick={() => setDeleteTarget(h)}>
            Delete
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
    {
      key: "actions",
      header: "",
      className: "admin-table__actions",
      render: (r) => (
        <div className="admin-table__actions">
          <Button size="sm" variant="secondary" onClick={() => void toggleRoomAvailability(r)}>
            {r.isAvailable ? "Disable" : "Enable"}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => openEditRoom(r)}>
            Edit
          </Button>
          <Button size="sm" variant="danger" onClick={() => setDeleteRoomTarget(r)}>
            Delete
          </Button>
        </div>
      ),
    },
  ];

  const totalPages = page?.totalPages ?? 0;

  return (
    <>
      <AdminPageHeader
        title="Hotel Management"
        description="Create, edit and delete hotels and manage rooms and availability."
        actions={
          <Button onClick={openCreate}>+ Add hotel</Button>
        }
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
        open={hotelModal.open}
        onClose={() => setHotelModal({ open: false, hotel: null })}
        title={hotelModal.hotel ? `Edit hotel #${hotelModal.hotel.id}` : "Add hotel"}
        wide
      >
        <div className="admin-form-grid">
          <Input label="Name *" value={hotelForm.name} onChange={(e) => setHotelForm({ ...hotelForm, name: e.target.value })} />
          <Input label="City *" value={hotelForm.city} onChange={(e) => setHotelForm({ ...hotelForm, city: e.target.value })} />
          <Input label="Country *" value={hotelForm.country} onChange={(e) => setHotelForm({ ...hotelForm, country: e.target.value })} />
          <Input label="Address *" value={hotelForm.address} onChange={(e) => setHotelForm({ ...hotelForm, address: e.target.value })} />
          <Input label="Star rating" type="number" min={1} max={5} value={hotelForm.starRating ?? ""} onChange={(e) => setHotelForm({ ...hotelForm, starRating: Number(e.target.value) })} />
          <Input label="Rating (0–5)" type="number" min={0} max={5} step={0.1} value={hotelForm.rating ?? ""} onChange={(e) => setHotelForm({ ...hotelForm, rating: Number(e.target.value) })} />
          <Textarea label="Description" value={hotelForm.description ?? ""} onChange={(e) => setHotelForm({ ...hotelForm, description: e.target.value })} />
          <Textarea label="Amenities (comma separated)" value={hotelForm.amenities ?? ""} onChange={(e) => setHotelForm({ ...hotelForm, amenities: e.target.value })} />
          <Textarea label="Photos (URLs, comma separated)" value={hotelForm.photos ?? ""} onChange={(e) => setHotelForm({ ...hotelForm, photos: e.target.value })} />
          {hotelModal.hotel && (
            <Select
              label="Status"
              value={hotelForm.isActive ? "true" : "false"}
              onChange={(e) => setHotelForm({ ...hotelForm, isActive: e.target.value === "true" })}
              options={[
                { value: "true", label: "Active" },
                { value: "false", label: "Inactive" },
              ]}
            />
          )}
        </div>
        {formError && <p className="admin-error-text">{formError}</p>}
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 20 }}>
          <Button variant="ghost" onClick={() => setHotelModal({ open: false, hotel: null })}>Cancel</Button>
          <Button loading={saving} onClick={() => void saveHotel()}>Save hotel</Button>
        </div>
      </Modal>

      <Modal
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        title="Delete hotel"
      >
        <p>
          Are you sure you want to delete <strong>{deleteTarget?.name}</strong>? This will also remove its rooms.
        </p>
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 20 }}>
          <Button variant="ghost" onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button variant="danger" loading={deleting} onClick={() => void doDeleteHotel()}>Delete</Button>
        </div>
      </Modal>

      <Modal
        open={roomsHotel !== null}
        onClose={() => setRoomsHotel(null)}
        title={roomsHotel ? `Rooms — ${roomsHotel.name}` : "Rooms"}
        wide
      >
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 14 }}>
          <Button size="sm" onClick={openCreateRoom}>+ Add room</Button>
        </div>
        {roomError && <p className="admin-error-text">{roomError}</p>}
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

      <Modal
        open={roomModal.open}
        onClose={() => setRoomModal({ open: false, room: null })}
        title={roomModal.room ? "Edit room" : "Add room"}
        wide
      >
        <div className="admin-form-grid">
          <Input label="Room number *" value={roomForm.roomNumber} onChange={(e) => setRoomForm({ ...roomForm, roomNumber: e.target.value })} />
          <Input label="Room type *" value={roomForm.roomType} onChange={(e) => setRoomForm({ ...roomForm, roomType: e.target.value })} />
          <Input label="Price per night *" type="number" min={0} step="0.01" value={roomForm.pricePerNight} onChange={(e) => setRoomForm({ ...roomForm, pricePerNight: Number(e.target.value) })} />
          <Input label="Currency" value={roomForm.currency ?? "USD"} onChange={(e) => setRoomForm({ ...roomForm, currency: e.target.value })} />
          <Input label="Max occupancy *" type="number" min={1} value={roomForm.maxOccupancy} onChange={(e) => setRoomForm({ ...roomForm, maxOccupancy: Number(e.target.value) })} />
          <Textarea label="Description" value={roomForm.description ?? ""} onChange={(e) => setRoomForm({ ...roomForm, description: e.target.value })} />
          <Textarea label="Amenities" value={roomForm.amenities ?? ""} onChange={(e) => setRoomForm({ ...roomForm, amenities: e.target.value })} />
          <Textarea label="Photos (URLs)" value={roomForm.photos ?? ""} onChange={(e) => setRoomForm({ ...roomForm, photos: e.target.value })} />
          <Select
            label="Available"
            value={roomForm.isAvailable === false ? "false" : "true"}
            onChange={(e) => setRoomForm({ ...roomForm, isAvailable: e.target.value === "true" })}
            options={[
              { value: "true", label: "Available" },
              { value: "false", label: "Unavailable" },
            ]}
          />
        </div>
        {roomError && <p className="admin-error-text">{roomError}</p>}
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 20 }}>
          <Button variant="ghost" onClick={() => setRoomModal({ open: false, room: null })}>Cancel</Button>
          <Button loading={roomSaving} onClick={() => void saveRoom()}>Save room</Button>
        </div>
      </Modal>

      <Modal
        open={deleteRoomTarget !== null}
        onClose={() => setDeleteRoomTarget(null)}
        title="Delete room"
      >
        <p>Delete room <strong>{deleteRoomTarget?.roomNumber}</strong> ({deleteRoomTarget?.roomType})?</p>
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 20 }}>
          <Button variant="ghost" onClick={() => setDeleteRoomTarget(null)}>Cancel</Button>
          <Button variant="danger" onClick={() => void doDeleteRoom()}>Delete</Button>
        </div>
      </Modal>
    </>
  );
};
