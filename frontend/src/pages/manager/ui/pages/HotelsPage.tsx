import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { hotelApi } from "../../../../entities/hotel/api/hotelApi";
import type { Hotel, HotelPayload, Room, RoomPayload } from "../../../../entities/hotel/model/types";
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
  ActiveBadge,
  AdminError,
  AdminPageHeader,
  AdminTable,
  AdminToolbar,
  type Column,
} from "../../../admin/ui/components/AdminUI";

const statusTone = (status: Hotel["status"]) =>
  status === "PUBLISHED" ? "green" : status === "PENDING" ? "amber" : status === "REJECTED" ? "red" : "gray";

const emptyHotelForm: HotelPayload = {
  name: "",
  address: "",
  city: "",
  country: "",
  description: "",
  starRating: 3,
  amenities: "[]",
  photos: "[]",
  contactPhone: "",
  contactEmail: "",
  website: "",
  checkInTime: "",
  checkOutTime: "",
  policies: "",
};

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

export const ManagerHotelsPage = () => {
  const [hotels, setHotels] = useState<Hotel[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [hotelModal, setHotelModal] = useState<{ open: boolean; hotel: Hotel | null }>({ open: false, hotel: null });
  const [hotelForm, setHotelForm] = useState<HotelPayload>(emptyHotelForm);
  const [hotelAmenities, setHotelAmenities] = useState("");
  const [hotelPhotos, setHotelPhotos] = useState<string[]>([]);
  const [hotelBusy, setHotelBusy] = useState(false);
  const [hotelError, setHotelError] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [pendingHotelPhoto, setPendingHotelPhoto] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const [roomsHotel, setRoomsHotel] = useState<Hotel | null>(null);
  const [rooms, setRooms] = useState<Room[] | null>(null);
  const [roomModal, setRoomModal] = useState<{ open: boolean; room: Room | null }>({ open: false, room: null });
  const [roomForm, setRoomForm] = useState<RoomPayload>(emptyRoomForm);
  const [roomAmenities, setRoomAmenities] = useState("");
  const [roomPhotos, setRoomPhotos] = useState<string[]>([]);
  const [roomBusy, setRoomBusy] = useState(false);
  const [roomError, setRoomError] = useState<string | null>(null);
  const [roomPhotoBusy, setRoomPhotoBusy] = useState(false);
  const [pendingRoomPhoto, setPendingRoomPhoto] = useState<string | null>(null);
  const roomPhotoInputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      setHotels(await hotelApi.getMyHotels());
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
    return (hotels ?? []).filter(
      (h) =>
        !q ||
        h.name.toLowerCase().includes(q) ||
        (h.city ?? "").toLowerCase().includes(q) ||
        (h.country ?? "").toLowerCase().includes(q),
    );
  }, [hotels, search]);

  const openHotelModal = (hotel: Hotel | null) => {
    setHotelError(null);
    setHotelForm(
      hotel
        ? {
            name: hotel.name,
            address: hotel.address ?? "",
            city: hotel.city ?? "",
            country: hotel.country ?? "",
            description: hotel.description ?? "",
            starRating: hotel.starRating ?? 3,
            amenities: hotel.amenities ?? "[]",
            photos: hotel.photos ?? "[]",
            contactPhone: hotel.contactPhone ?? "",
            contactEmail: hotel.contactEmail ?? "",
            website: hotel.website ?? "",
            checkInTime: hotel.checkInTime ?? "",
            checkOutTime: hotel.checkOutTime ?? "",
            policies: hotel.policies ?? "",
          }
        : emptyHotelForm,
    );
    setHotelAmenities(parseStringArray(hotel?.amenities).join(", "));
    setHotelPhotos(parseStringArray(hotel?.photos));
    setHotelModal({ open: true, hotel });
  };

  const saveHotel = async () => {
    setHotelBusy(true);
    setHotelError(null);
    try {
      const amenities = JSON.stringify(
        hotelAmenities.split(",").map((s) => s.trim()).filter(Boolean),
      );
      const payload: HotelPayload = {
        ...hotelForm,
        amenities,
        photos: JSON.stringify(hotelPhotos),
      };
      if (hotelModal.hotel) {
        await hotelApi.updateManagerHotel(hotelModal.hotel.id, payload);
      } else {
        await hotelApi.createManagerHotel(payload);
      }
      setHotelModal({ open: false, hotel: null });
      await load();
    } catch (err) {
      setHotelError(errorMessage(err));
    } finally {
      setHotelBusy(false);
    }
  };

  const uploadPhoto = async (file: File | undefined) => {
    const hotel = hotelModal.hotel;
    if (!file || !hotel) return;
    const previewUrl = URL.createObjectURL(file);
    setPendingHotelPhoto(previewUrl);
    setPhotoBusy(true);
    setHotelError(null);
    try {
      const photo = await hotelApi.uploadHotelPhoto(hotel.id, file);
      const next = [...hotelPhotos, photo.url];
      setHotelPhotos(next);
      setHotelForm((f) => ({ ...f, photos: JSON.stringify(next) }));
      await hotelApi.updateManagerHotel(hotel.id, { photos: JSON.stringify(next) });
      await load();
    } catch (err) {
      setHotelError(errorMessage(err));
    } finally {
      URL.revokeObjectURL(previewUrl);
      setPendingHotelPhoto(null);
      setPhotoBusy(false);
      if (photoInputRef.current) photoInputRef.current.value = "";
    }
  };

  const removePhoto = async (url: string) => {
    if (!hotelModal.hotel) return;
    setPhotoBusy(true);
    try {
      await hotelApi.deleteHotelPhoto(hotelModal.hotel.id, url);
      const next = hotelPhotos.filter((p) => p !== url);
      setHotelPhotos(next);
      setHotelForm((f) => ({ ...f, photos: JSON.stringify(next) }));
      await hotelApi.updateManagerHotel(hotelModal.hotel.id, { photos: JSON.stringify(next) });
      await load();
    } catch (err) {
      setHotelError(errorMessage(err));
    } finally {
      setPhotoBusy(false);
    }
  };

  const submitHotel = async (hotel: Hotel) => {
    try {
      await hotelApi.submitManagerHotel(hotel.id);
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const deleteHotel = async (hotel: Hotel) => {
    if (!window.confirm(`Delete draft hotel "${hotel.name}"?`)) return;
    try {
      await hotelApi.deleteManagerHotel(hotel.id);
      await load();
    } catch (err) {
      setError(errorMessage(err));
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

  const openRoomModal = (room: Room | null) => {
    setRoomError(null);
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
        : { ...emptyRoomForm, hotelId: roomsHotel?.id },
    );
    setRoomAmenities(parseStringArray(room?.amenities).join(", "));
    setRoomPhotos(parseStringArray(room?.photos));
    setRoomModal({ open: true, room });
  };

  const saveRoom = async () => {
    if (!roomsHotel) return;
    setRoomBusy(true);
    setRoomError(null);
    try {
      const payload: RoomPayload = {
        ...roomForm,
        hotelId: roomsHotel.id,
        amenities: JSON.stringify(roomAmenities.split(",").map((s) => s.trim()).filter(Boolean)),
        photos: JSON.stringify(roomPhotos),
      };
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
      setRoomBusy(false);
    }
  };

  const uploadRoomPhoto = async (file: File | undefined) => {
    const hotelId = roomsHotel?.id;
    if (!file || !hotelId) return;
    const previewUrl = URL.createObjectURL(file);
    setPendingRoomPhoto(previewUrl);
    setRoomPhotoBusy(true);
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
      setRoomPhotoBusy(false);
      if (roomPhotoInputRef.current) roomPhotoInputRef.current.value = "";
    }
  };

  const deleteRoom = async (room: Room) => {
    if (!roomsHotel || !window.confirm(`Delete room ${room.roomNumber}?`)) return;
    try {
      await hotelApi.deleteRoom(room.id);
      setRooms(await hotelApi.getAllHotelRoomsAdmin(roomsHotel.id));
    } catch (err) {
      setRoomError(errorMessage(err));
    }
  };

  const roomColumns: Column<Room>[] = [
    { key: "number", header: "Room", render: (r) => <strong>{r.roomNumber}</strong> },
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

  const columns: Column<Hotel>[] = [
    {
      key: "hotel",
      header: "Hotel",
      render: (h) => (
        <div>
          <strong>{h.name}</strong>
          <div className="admin-muted">{[h.city, h.country].filter(Boolean).join(", ")}</div>
        </div>
      ),
    },
    { key: "stars", header: "Stars", render: (h) => (h.starRating ? "★".repeat(h.starRating) : "—") },
    {
      key: "status",
      header: "Status",
      render: (h) => <Badge tone={statusTone(h.status)}>{h.status ?? "DRAFT"}</Badge>,
    },
    { key: "active", header: "Public", render: (h) => <ActiveBadge active={h.isActive ?? false} /> },
    {
      key: "review",
      header: "Review notes",
      render: (h) => h.reviewNotes ?? "—",
    },
    {
      key: "actions",
      header: "",
      className: "admin-table__actions",
      render: (h) => (
        <div className="admin-table__actions">
          <Button size="sm" variant="secondary" onClick={() => openHotelModal(h)}>Edit</Button>
          <Button size="sm" variant="secondary" onClick={() => void loadRooms(h)}>Rooms</Button>
          {(h.status === "DRAFT" || h.status === "REJECTED") && (
            <Button size="sm" onClick={() => void submitHotel(h)}>Submit</Button>
          )}
          {(h.status === "DRAFT" || h.status === "REJECTED") && (
            <Button size="sm" variant="danger" onClick={() => void deleteHotel(h)}>Delete</Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <AdminPageHeader
        title="My Hotels"
        description="Complete and manage the hotels assigned to you. Submit finished hotels for admin approval."
      />

      {error && <AdminError message={error} onRetry={() => void load()} />}
      {!error && hotels === null && <Spinner label="Loading hotels…" />}

      {hotels !== null && (
        <>
          <AdminToolbar search={search} onSearch={setSearch} searchPlaceholder="Search assigned hotels…" />
          <AdminTable
            columns={columns}
            rows={filtered}
            rowKey={(h) => h.id}
            emptyTitle="No hotels assigned"
            emptyDescription="Ask an administrator to assign a hotel or create a draft hotel for you."
          />
        </>
      )}

      <Modal
        open={hotelModal.open}
        onClose={() => setHotelModal({ open: false, hotel: null })}
        title={hotelModal.hotel ? `Edit ${hotelModal.hotel.name}` : "Hotel"}
        wide
      >
        <div className="admin-form-grid">
          <Input label="Hotel name *" value={hotelForm.name} onChange={(e) => setHotelForm({ ...hotelForm, name: e.target.value })} />
          <Input label="Address" value={hotelForm.address} onChange={(e) => setHotelForm({ ...hotelForm, address: e.target.value })} />
          <Input label="City" value={hotelForm.city} onChange={(e) => setHotelForm({ ...hotelForm, city: e.target.value })} />
          <Input label="Country" value={hotelForm.country} onChange={(e) => setHotelForm({ ...hotelForm, country: e.target.value })} />
          <Input label="Star rating" type="number" min={1} max={5} value={hotelForm.starRating ?? ""} onChange={(e) => setHotelForm({ ...hotelForm, starRating: Number(e.target.value) })} />
          <Input label="Check-in time" type="time" value={hotelForm.checkInTime ?? ""} onChange={(e) => setHotelForm({ ...hotelForm, checkInTime: e.target.value })} />
          <Input label="Check-out time" type="time" value={hotelForm.checkOutTime ?? ""} onChange={(e) => setHotelForm({ ...hotelForm, checkOutTime: e.target.value })} />
          <Input label="Contact phone" value={hotelForm.contactPhone ?? ""} onChange={(e) => setHotelForm({ ...hotelForm, contactPhone: e.target.value })} />
          <Input label="Contact email" type="email" value={hotelForm.contactEmail ?? ""} onChange={(e) => setHotelForm({ ...hotelForm, contactEmail: e.target.value })} />
          <Input label="Website" value={hotelForm.website ?? ""} onChange={(e) => setHotelForm({ ...hotelForm, website: e.target.value })} />
          <Textarea label="Description" rows={4} value={hotelForm.description ?? ""} onChange={(e) => setHotelForm({ ...hotelForm, description: e.target.value })} />
          <Textarea label="Accommodation policies" rows={3} value={hotelForm.policies ?? ""} onChange={(e) => setHotelForm({ ...hotelForm, policies: e.target.value })} />
          <Input label="Amenities (comma separated)" value={hotelAmenities} onChange={(e) => setHotelAmenities(e.target.value)} />
        </div>

        {hotelModal.hotel && (
          <div style={{ marginTop: 18 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
              <strong>Photos</strong>
              <div>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  hidden
                  onChange={(e) => void uploadPhoto(e.target.files?.[0])}
                />
                <Button size="sm" variant="secondary" loading={photoBusy} onClick={() => photoInputRef.current?.click()}>
                  Upload photo
                </Button>
              </div>
            </div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              {hotelPhotos.map((url) => {
                const src = resolveMediaUrl(url);
                return (
                  <div key={url} style={{ position: "relative", width: 110, height: 80 }}>
                    {src ? <img src={src} alt="Hotel" style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 8 }} /> : null}
                    <button
                      type="button"
                      onClick={() => void removePhoto(url)}
                      disabled={photoBusy}
                      style={{ position: "absolute", top: 4, right: 4, border: 0, borderRadius: "50%", width: 22, height: 22, background: "#b23b3b", color: "#fff" }}
                      aria-label="Remove photo"
                    >
                      ×
                    </button>
                  </div>
                );
              })}
              {pendingHotelPhoto && (
                <div style={{ position: "relative", width: 110, height: 80 }}>
                  <img src={pendingHotelPhoto} alt="Uploading hotel photo" style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 8, opacity: 0.6 }} />
                  <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0, 0, 0, 0.45)", color: "#fff", fontSize: 11, borderRadius: 8 }}>
                    Uploading…
                  </div>
                </div>
              )}
              {hotelPhotos.length === 0 && !pendingHotelPhoto && <span className="admin-muted">No photos uploaded yet.</span>}
            </div>
          </div>
        )}

        {hotelError && <p className="admin-error-text">{hotelError}</p>}
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 20 }}>
          <Button variant="ghost" onClick={() => setHotelModal({ open: false, hotel: null })}>Cancel</Button>
          <Button loading={hotelBusy} disabled={!hotelForm.name.trim() || photoBusy} onClick={() => void saveHotel()}>
            {hotelModal.hotel ? "Save changes" : "Create draft hotel"}
          </Button>
        </div>
      </Modal>

      <Modal
        open={roomsHotel !== null}
        onClose={() => setRoomsHotel(null)}
        title={roomsHotel ? `Rooms — ${roomsHotel.name}` : "Rooms"}
        wide
      >
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 12 }}>
          <Button size="sm" onClick={() => openRoomModal(null)}>+ Add room</Button>
        </div>
        {rooms === null ? (
          <Spinner label="Loading rooms…" />
        ) : (
          <AdminTable columns={roomColumns} rows={rooms} rowKey={(r) => r.id} emptyTitle="No rooms" emptyDescription="Add rooms to this hotel." />
        )}
        {roomError && <p className="admin-error-text">{roomError}</p>}
      </Modal>

      <Modal
        open={roomModal.open}
        onClose={() => setRoomModal({ open: false, room: null })}
        title={roomModal.room ? `Edit room ${roomModal.room.roomNumber}` : "Add room"}
        wide
      >
        <div className="admin-form-grid">
          <Select label="Room type" value={roomForm.roomType} onChange={(e) => setRoomForm({ ...roomForm, roomType: e.target.value })} options={["Standard", "Deluxe", "Suite", "Family", "Twin", "Single"].map((v) => ({ value: v, label: v }))} />
          <Input label="Room number *" value={roomForm.roomNumber} onChange={(e) => setRoomForm({ ...roomForm, roomNumber: e.target.value })} />
          <Input label="Price per night *" type="number" min={0} step="0.01" value={roomForm.pricePerNight} onChange={(e) => setRoomForm({ ...roomForm, pricePerNight: Number(e.target.value) })} />
          <Input label="Currency" value={roomForm.currency ?? "USD"} onChange={(e) => setRoomForm({ ...roomForm, currency: e.target.value })} />
          <Input label="Max occupancy *" type="number" min={1} value={roomForm.maxOccupancy} onChange={(e) => setRoomForm({ ...roomForm, maxOccupancy: Number(e.target.value) })} />
          <Select label="Availability" value={roomForm.isAvailable ? "true" : "false"} onChange={(e) => setRoomForm({ ...roomForm, isAvailable: e.target.value === "true" })} options={[{ value: "true", label: "Available" }, { value: "false", label: "Unavailable" }]} />
          <Textarea label="Description" rows={3} value={roomForm.description ?? ""} onChange={(e) => setRoomForm({ ...roomForm, description: e.target.value })} />
          <Input label="Amenities (comma separated)" value={roomAmenities} onChange={(e) => setRoomAmenities(e.target.value)} />
          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
              <span className="admin-muted">Photos</span>
              <div>
                <input
                  ref={roomPhotoInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  hidden
                  onChange={(e) => void uploadRoomPhoto(e.target.files?.[0])}
                />
                <Button size="sm" variant="secondary" loading={roomPhotoBusy} onClick={() => roomPhotoInputRef.current?.click()}>
                  Upload photo
                </Button>
              </div>
            </div>
            <Textarea label="Or photo URLs (one per line)" rows={2} value={roomPhotos.join("\n")} onChange={(e) => setRoomPhotos(e.target.value.split("\n").map((s) => s.trim()).filter(Boolean))} />
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 10 }}>
              {roomPhotos.map((url) => {
                const src = resolveMediaUrl(url);
                return src ? <img key={url} src={src} alt="Room" style={{ width: 90, height: 64, objectFit: "cover", borderRadius: 8 }} /> : null;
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
        </div>
        {roomError && <p className="admin-error-text">{roomError}</p>}
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 20 }}>
          <Button variant="ghost" onClick={() => setRoomModal({ open: false, room: null })}>Cancel</Button>
          <Button loading={roomBusy} disabled={!roomForm.roomNumber.trim() || !roomForm.pricePerNight || roomPhotoBusy} onClick={() => void saveRoom()}>
            {roomModal.room ? "Save room" : "Create room"}
          </Button>
        </div>
      </Modal>
    </>
  );
};
