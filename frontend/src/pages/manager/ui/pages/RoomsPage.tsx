import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { hotelApi } from "../../../../entities/hotel/api/hotelApi";
import type { Hotel, Room, RoomPayload } from "../../../../entities/hotel/model/types";
import { parseStringArray } from "../../../../shared/lib/json";
import { resolveMediaUrl } from "../../../../shared/lib/media";
import { formatPrice } from "../../../../shared/lib/format";
import { errorMessage } from "../../../../shared/lib/error";
import { Badge } from "../../../../shared/ui/Badge";
import { Button } from "../../../../shared/ui/Button";
import { Input, Select, Textarea } from "../../../../shared/ui/Input";
import { Modal } from "../../../../shared/ui/Modal";
import { Spinner } from "../../../../shared/ui/Spinner";
import {
  AdminError,
  AdminPageHeader,
  AdminTable,
  AdminToolbar,
  FilterSelect,
  type Column,
} from "../../../admin/ui/components/AdminUI";

const ROOM_TYPES = ["Standard", "Deluxe", "Suite", "Family", "Twin", "Single"];

interface RoomRow extends Room {
  hotelName: string;
}

const emptyRoomForm: RoomPayload = {
  roomType: "Standard",
  roomNumber: "",
  pricePerNight: 0,
  currency: "USD",
  maxOccupancy: 2,
  description: "",
  amenities: "[]",
  photos: "[]",
  isAvailable: true,
};

export const ManagerRoomsPage = () => {
  const [hotels, setHotels] = useState<Hotel[] | null>(null);
  const [rooms, setRooms] = useState<RoomRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [hotelFilter, setHotelFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [availFilter, setAvailFilter] = useState("ALL");

  const [roomModal, setRoomModal] = useState<{ open: boolean; room: RoomRow | null }>({ open: false, room: null });
  const [roomForm, setRoomForm] = useState<RoomPayload>(emptyRoomForm);
  const [formHotelId, setFormHotelId] = useState<number | null>(null);
  const [roomAmenities, setRoomAmenities] = useState("");
  const [roomPhotos, setRoomPhotos] = useState<string[]>([]);
  const [roomBusy, setRoomBusy] = useState(false);
  const [roomError, setRoomError] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [pendingRoomPhoto, setPendingRoomPhoto] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      const hotelList = await hotelApi.getMyHotels();
      setHotels(hotelList);
      const roomLists = await Promise.all(
        hotelList.map((h) => hotelApi.getAllHotelRoomsAdmin(h.id).catch(() => [] as Room[])),
      );
      const nameById = new Map(hotelList.map((h) => [h.id, h.name]));
      setRooms(
        roomLists.flat().map((r) => ({ ...r, hotelName: nameById.get(r.hotelId) ?? `Hotel #${r.hotelId}` })),
      );
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const roomTypes = useMemo(() => {
    const types = new Set((rooms ?? []).map((r) => r.roomType).filter((t): t is string => Boolean(t)));
    return [...types].sort();
  }, [rooms]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (rooms ?? []).filter((r) => {
      if (hotelFilter !== "ALL" && String(r.hotelId) !== hotelFilter) return false;
      if (typeFilter !== "ALL" && r.roomType !== typeFilter) return false;
      if (availFilter === "AVAILABLE" && !r.isAvailable) return false;
      if (availFilter === "UNAVAILABLE" && r.isAvailable) return false;
      if (!q) return true;
      return (
        r.roomNumber?.toLowerCase().includes(q) ||
        r.hotelName.toLowerCase().includes(q) ||
        (r.roomType ?? "").toLowerCase().includes(q)
      );
    });
  }, [rooms, search, hotelFilter, typeFilter, availFilter]);

  const openRoomModal = (room: RoomRow | null) => {
    setRoomError(null);
    setFormHotelId(room?.hotelId ?? hotels?.[0]?.id ?? null);
    setRoomForm(
      room
        ? {
            hotelId: room.hotelId,
            roomType: room.roomType ?? "Standard",
            roomNumber: room.roomNumber ?? "",
            pricePerNight: Number(room.pricePerNight ?? 0),
            currency: room.currency ?? "USD",
            maxOccupancy: room.maxOccupancy ?? 2,
            description: room.description ?? "",
            amenities: room.amenities ?? "[]",
            photos: room.photos ?? "[]",
            isAvailable: room.isAvailable ?? true,
          }
        : emptyRoomForm,
    );
    setRoomAmenities(parseStringArray(room?.amenities).join(", "));
    setRoomPhotos(parseStringArray(room?.photos));
    setRoomModal({ open: true, room });
  };

  const saveRoom = async () => {
    const hotelId = roomModal.room?.hotelId ?? formHotelId;
    if (!hotelId) {
      setRoomError("Select a hotel for the room");
      return;
    }
    setRoomBusy(true);
    setRoomError(null);
    try {
      const payload: RoomPayload = {
        ...roomForm,
        hotelId,
        amenities: JSON.stringify(roomAmenities.split(",").map((s) => s.trim()).filter(Boolean)),
        photos: JSON.stringify(roomPhotos),
      };
      if (roomModal.room) {
        await hotelApi.updateRoom(roomModal.room.id, payload);
      } else {
        await hotelApi.createRoom(payload);
      }
      setRoomModal({ open: false, room: null });
      await load();
    } catch (err) {
      setRoomError(errorMessage(err));
    } finally {
      setRoomBusy(false);
    }
  };

  const deleteRoom = async (room: RoomRow) => {
    if (!window.confirm(`Delete room ${room.roomNumber} at ${room.hotelName}?`)) return;
    try {
      await hotelApi.deleteRoom(room.id);
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const uploadRoomPhoto = async (file: File | undefined) => {
    const hotelId = roomModal.room?.hotelId ?? formHotelId;
    if (!file || !hotelId) return;
    const previewUrl = URL.createObjectURL(file);
    setPendingRoomPhoto(previewUrl);
    setPhotoBusy(true);
    setRoomError(null);
    try {
      const photo = await hotelApi.uploadHotelPhoto(hotelId, file);
      const next = [...roomPhotos, photo.url];
      setRoomPhotos(next);
      setRoomForm((f) => ({ ...f, photos: JSON.stringify(next) }));
    } catch (err) {
      setRoomError(errorMessage(err));
    } finally {
      URL.revokeObjectURL(previewUrl);
      setPendingRoomPhoto(null);
      setPhotoBusy(false);
      if (photoInputRef.current) photoInputRef.current.value = "";
    }
  };

  const columns: Column<RoomRow>[] = [
    { key: "hotel", header: "Hotel", render: (r) => <strong>{r.hotelName}</strong> },
    { key: "number", header: "Room", render: (r) => r.roomNumber ?? "—" },
    { key: "type", header: "Type", render: (r) => r.roomType ?? "—" },
    { key: "price", header: "Price / night", render: (r) => formatPrice(r.pricePerNight, r.currency ?? "USD") },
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
      render: (r) => (r.onHold ? <Badge tone="amber">On hold</Badge> : <span className="admin-muted">—</span>),
    },
    {
      key: "actions",
      header: "",
      className: "admin-table__actions",
      render: (r) => (
        <div className="admin-table__actions">
          <Button size="sm" variant="secondary" onClick={() => openRoomModal(r)}>Edit</Button>
          <Button size="sm" variant="danger" onClick={() => void deleteRoom(r)}>Delete</Button>
        </div>
      ),
    },
  ];

  const hotelOptions = (hotels ?? []).map((h) => ({ value: String(h.id), label: h.name }));

  return (
    <>
      <AdminPageHeader
        title="Room Management"
        description="Manage rooms across all hotels assigned to you. Rooms can only be added to your assigned hotels."
        actions={<Button onClick={() => openRoomModal(null)} disabled={!hotels?.length}>+ Add room</Button>}
      />

      {error && <AdminError message={error} onRetry={() => void load()} />}
      {!error && rooms === null && <Spinner label="Loading rooms…" />}

      {rooms !== null && (
        <>
          <AdminToolbar search={search} onSearch={setSearch} searchPlaceholder="Search rooms, hotels…">
            <FilterSelect
              label="Hotel"
              value={hotelFilter}
              onChange={setHotelFilter}
              options={[{ value: "ALL", label: "All hotels" }, ...hotelOptions]}
            />
            <FilterSelect
              label="Room type"
              value={typeFilter}
              onChange={setTypeFilter}
              options={[{ value: "ALL", label: "All types" }, ...roomTypes.map((t) => ({ value: t, label: t }))]}
            />
            <FilterSelect
              label="Availability"
              value={availFilter}
              onChange={setAvailFilter}
              options={[
                { value: "ALL", label: "All" },
                { value: "AVAILABLE", label: "Available" },
                { value: "UNAVAILABLE", label: "Unavailable" },
              ]}
            />
          </AdminToolbar>
          <AdminTable
            columns={columns}
            rows={filtered}
            rowKey={(r) => r.id}
            emptyTitle="No rooms found"
            emptyDescription="Add rooms to your assigned hotels to start managing inventory."
          />
          <p className="admin-muted" style={{ marginTop: 12 }}>{filtered.length} rooms</p>
        </>
      )}

      <Modal
        open={roomModal.open}
        onClose={() => setRoomModal({ open: false, room: null })}
        title={roomModal.room ? `Edit room ${roomModal.room.roomNumber}` : "Add room"}
        wide
      >
        <div className="admin-form-grid">
          {!roomModal.room && (
            <Select
              label="Hotel *"
              value={formHotelId == null ? "" : String(formHotelId)}
              onChange={(e) => setFormHotelId(e.target.value ? Number(e.target.value) : null)}
              options={[{ value: "", label: "Select hotel…" }, ...hotelOptions]}
            />
          )}
          <Select label="Room type" value={roomForm.roomType} onChange={(e) => setRoomForm({ ...roomForm, roomType: e.target.value })} options={ROOM_TYPES.map((v) => ({ value: v, label: v }))} />
          <Input label="Room number *" value={roomForm.roomNumber} onChange={(e) => setRoomForm({ ...roomForm, roomNumber: e.target.value })} />
          <Input label="Price per night *" type="number" min={0} step="0.01" value={roomForm.pricePerNight} onChange={(e) => setRoomForm({ ...roomForm, pricePerNight: Number(e.target.value) })} />
          <Input label="Currency" value={roomForm.currency ?? "USD"} onChange={(e) => setRoomForm({ ...roomForm, currency: e.target.value })} />
          <Input label="Max occupancy *" type="number" min={1} value={roomForm.maxOccupancy} onChange={(e) => setRoomForm({ ...roomForm, maxOccupancy: Number(e.target.value) })} />
          <Select label="Availability" value={roomForm.isAvailable ? "true" : "false"} onChange={(e) => setRoomForm({ ...roomForm, isAvailable: e.target.value === "true" })} options={[{ value: "true", label: "Available" }, { value: "false", label: "Unavailable" }]} />
          <Textarea label="Description" rows={3} value={roomForm.description ?? ""} onChange={(e) => setRoomForm({ ...roomForm, description: e.target.value })} />
          <Input label="Amenities (comma separated)" value={roomAmenities} onChange={(e) => setRoomAmenities(e.target.value)} />
        </div>

        <div style={{ marginTop: 14 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
            <strong>Photos</strong>
            <div>
              <input
                ref={photoInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                hidden
                onChange={(e) => void uploadRoomPhoto(e.target.files?.[0])}
              />
              <Button size="sm" variant="secondary" loading={photoBusy} onClick={() => photoInputRef.current?.click()}>
                Upload photo
              </Button>
            </div>
          </div>
          <Textarea
            label="Or photo URLs (one per line)"
            rows={2}
            value={roomPhotos.join("\n")}
            onChange={(e) => {
              const next = e.target.value.split("\n").map((s) => s.trim()).filter(Boolean);
              setRoomPhotos(next);
              setRoomForm((f) => ({ ...f, photos: JSON.stringify(next) }));
            }}
          />
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 10 }}>
            {roomPhotos.map((url) => {
              const src = resolveMediaUrl(url);
              return src ? (
                <img key={url} src={src} alt="Room" style={{ width: 90, height: 64, objectFit: "cover", borderRadius: 8 }} />
              ) : null;
            })}
            {pendingRoomPhoto && (
              <div style={{ position: "relative", width: 90, height: 64 }}>
                <img src={pendingRoomPhoto} alt="Uploading room photo" style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 8, opacity: 0.6 }} />
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0, 0, 0, 0.45)", color: "#fff", fontSize: 11, borderRadius: 8 }}>
                  Uploading…
                </div>
              </div>
            )}
          </div>
        </div>

        {roomError && <p className="admin-error-text">{roomError}</p>}
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 20 }}>
          <Button variant="ghost" onClick={() => setRoomModal({ open: false, room: null })}>Cancel</Button>
          <Button
            loading={roomBusy}
            disabled={!roomForm.roomNumber.trim() || !roomForm.pricePerNight || (!roomModal.room && !formHotelId) || photoBusy}
            onClick={() => void saveRoom()}
          >
            {roomModal.room ? "Save room" : "Create room"}
          </Button>
        </div>
      </Modal>
    </>
  );
};
