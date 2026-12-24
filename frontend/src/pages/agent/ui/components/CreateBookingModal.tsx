import { useEffect, useMemo, useState, type FormEvent } from "react";
import { bookingApiClient } from "../../../../entities/booking/api/bookingApi";
import { hotelApi } from "../../../../entities/hotel/api/hotelApi";
import type { Hotel, Room } from "../../../../entities/hotel/model/types";
import type { Booking } from "../../../../entities/booking/model/types";

export interface BookingClientOption {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
}
import { errorMessage } from "../../../../shared/lib/error";
import { formatPrice } from "../../../../shared/lib/format";
import { Button } from "../../../../shared/ui/Button";
import { Input, Select, Textarea } from "../../../../shared/ui/Input";
import { Modal } from "../../../../shared/ui/Modal";
import { Spinner } from "../../../../shared/ui/Spinner";
import { Badge } from "../../../../shared/ui/Badge";

interface CreateBookingModalProps {
  open: boolean;
  onClose: () => void;
  clients: BookingClientOption[];
  initialClientId?: number | null;
  onCreated?: (booking: Booking) => void;
}

const todayPlus = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const CreateBookingModal = ({ open, onClose, clients, initialClientId, onCreated }: CreateBookingModalProps) => {
  const [hotels, setHotels] = useState<Hotel[] | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [roomsLoading, setRoomsLoading] = useState(false);
  const [clientId, setClientId] = useState("");
  const [hotelId, setHotelId] = useState("");
  const [roomId, setRoomId] = useState("");
  const [checkIn, setCheckIn] = useState(todayPlus(1));
  const [checkOut, setCheckOut] = useState(todayPlus(3));
  const [guests, setGuests] = useState("1");
  const [requests, setRequests] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Booking | null>(null);

  useEffect(() => {
    if (!open) return;
    setClientId(initialClientId != null ? String(initialClientId) : "");
    setHotelId("");
    setRoomId("");
    setCheckIn(todayPlus(1));
    setCheckOut(todayPlus(3));
    setGuests("1");
    setRequests("");
    setError(null);
    setResult(null);
    setRooms([]);
    if (hotels === null) {
      hotelApi
        .getAllHotels()
        .then(setHotels)
        .catch((err: unknown) => setError(errorMessage(err)));
    }
  }, [open, hotels, initialClientId]);

  useEffect(() => {
    if (!open || !hotelId) {
      setRooms([]);
      setRoomId("");
      return;
    }
    let cancelled = false;
    setRoomsLoading(true);
    setRoomId("");
    hotelApi
      .getHotelRooms(Number(hotelId))
      .then((list) => {
        if (!cancelled) setRooms(list.filter((r) => r.isAvailable !== false));
      })
      .catch(() => {
        if (!cancelled) setRooms([]);
      })
      .finally(() => {
        if (!cancelled) setRoomsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, hotelId]);

  const activeHotels = useMemo(
    () => (hotels ?? []).filter((h) => h.isActive !== false),
    [hotels],
  );

  const selectedRoom = rooms.find((r) => String(r.id) === roomId) ?? null;
  const nights = useMemo(() => {
    if (!checkIn || !checkOut) return 0;
    const diff = new Date(`${checkOut}T00:00:00`).getTime() - new Date(`${checkIn}T00:00:00`).getTime();
    return Math.max(0, Math.round(diff / 86_400_000));
  }, [checkIn, checkOut]);
  const total = nights * (selectedRoom?.pricePerNight != null ? Number(selectedRoom.pricePerNight) : 0);

  const canSubmit =
    Boolean(clientId) &&
    Boolean(hotelId) &&
    Boolean(roomId) &&
    nights > 0 &&
    !submitting;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    setError(null);
    try {
      const booking = await bookingApiClient.createBookingForClient({
        clientUserId: Number(clientId),
        hotelId: Number(hotelId),
        roomId: Number(roomId),
        checkInDate: checkIn,
        checkOutDate: checkOut,
        numberOfGuests: Math.max(1, Number(guests) || 1),
        specialRequests: requests.trim() || undefined,
      });
      setResult(booking);
      onCreated?.(booking);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const close = () => {
    if (!submitting) onClose();
  };

  const clientOptions = clients.map((c) => ({
    value: String(c.id),
    label: `${c.firstName} ${c.lastName} — ${c.email}`,
  }));

  return (
    <Modal open={open} onClose={close} title={result ? "Booking created" : "Create booking for client"} wide>
      {result ? (
        <div>
          <p>
            Booking <strong>#{result.id}</strong> was created successfully.
          </p>
          <div style={{ display: "flex", gap: 10, alignItems: "center", margin: "12px 0" }}>
            <Badge tone="blue">{result.status}</Badge>
            <span>{formatPrice(result.price, result.currency ?? "USD")}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <Button onClick={onClose}>Done</Button>
          </div>
        </div>
      ) : (
        <form onSubmit={(e) => void onSubmit(e)}>
          {error && <div className="admin-error-text" style={{ marginBottom: 12 }}>{error}</div>}

          {hotels === null && !error ? (
            <Spinner label="Loading hotels…" />
          ) : (
            <div className="admin-form-grid">
              <Select
                label="Customer *"
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                options={[{ value: "", label: "Select a client…" }, ...clientOptions]}
                required
              />
              <Select
                label="Hotel *"
                value={hotelId}
                onChange={(e) => setHotelId(e.target.value)}
                options={[
                  { value: "", label: "Select a hotel…" },
                  ...activeHotels.map((h) => ({
                    value: String(h.id),
                    label: [h.name, h.city, h.country].filter(Boolean).join(", "),
                  })),
                ]}
                required
              />
              <Select
                label="Room *"
                value={roomId}
                onChange={(e) => setRoomId(e.target.value)}
                disabled={!hotelId || roomsLoading}
                options={[
                  { value: "", label: roomsLoading ? "Loading rooms…" : hotelId ? "Select a room…" : "Choose a hotel first" },
                  ...rooms.map((r) => ({
                    value: String(r.id),
                    label: `${r.roomType ?? "Room"}${r.roomNumber ? ` · ${r.roomNumber}` : ""} — ${formatPrice(r.pricePerNight, r.currency ?? "USD")}/night`,
                  })),
                ]}
                required
              />
              <Input
                label="Check-in *"
                type="date"
                min={todayPlus(0)}
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                required
              />
              <Input
                label="Check-out *"
                type="date"
                min={checkIn}
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                required
              />
              <Input
                label="Travellers"
                type="number"
                min={1}
                max={selectedRoom?.maxOccupancy ?? 10}
                value={guests}
                onChange={(e) => setGuests(e.target.value)}
              />
            </div>
          )}

          <div style={{ marginTop: 14 }}>
            <Textarea
              label="Special requests (optional)"
              placeholder="Late arrival, extra bed, etc."
              value={requests}
              onChange={(e) => setRequests(e.target.value)}
            />
          </div>

          {selectedRoom && nights > 0 && (
            <p className="admin-muted" style={{ marginTop: 10 }}>
              Estimated total: <strong>{formatPrice(total, selectedRoom.currency ?? "USD")}</strong>{" "}
              ({nights} night{nights === 1 ? "" : "s"})
            </p>
          )}

          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 18 }}>
            <Button type="button" variant="ghost" onClick={close} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting} disabled={!canSubmit}>
              Create booking
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
};
