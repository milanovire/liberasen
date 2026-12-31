import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Modal } from "../../../shared/ui/Modal";
import { Button } from "../../../shared/ui/Button";
import { Input, Textarea } from "../../../shared/ui/Input";
import { Spinner } from "../../../shared/ui/Spinner";
import { Badge } from "../../../shared/ui/Badge";
import { bookingApiClient } from "../../../entities/booking/api/bookingApi";
import type { Hotel, Room } from "../../../entities/hotel/model/types";
import { HotelMap } from "../../../entities/hotel/ui/HotelMap";
import type { Booking } from "../../../entities/booking/model/types";
import { notifyBookingsChanged } from "../../../entities/booking/model/bookingEvents";
import { notifyNotificationsChanged } from "../../../entities/notification/model/notificationEvents";
import { errorMessage } from "../../../shared/lib/error";
import { formatPrice, toApiDateTime, toLocalDateTimeInput } from "../../../shared/lib/format";
import "./BookingModal.scss";

interface BookingModalProps {
  open: boolean;
  onClose: () => void;
  hotel: Hotel | null;
  room: Room | null;
}

const defaultCheckIn = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(14, 0, 0, 0);
  return d;
};

const defaultCheckOut = () => {
  const d = defaultCheckIn();
  d.setDate(d.getDate() + 2);
  d.setHours(11, 0, 0, 0);
  return d;
};

export const BookingModal = ({ open, onClose, hotel, room }: BookingModalProps) => {
  const [checkIn, setCheckIn] = useState(() => toLocalDateTimeInput(defaultCheckIn()));
  const [checkOut, setCheckOut] = useState(() => toLocalDateTimeInput(defaultCheckOut()));
  const [guests, setGuests] = useState("1");
  const [requests, setRequests] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Booking | null>(null);

  useEffect(() => {
    if (open) {
      setCheckIn(toLocalDateTimeInput(defaultCheckIn()));
      setCheckOut(toLocalDateTimeInput(defaultCheckOut()));
      setGuests("1");
      setRequests("");
      setError(null);
      setResult(null);
    }
  }, [open]);

  const nights = useMemo(() => {
    if (!checkIn || !checkOut) return 0;
    const diff = new Date(checkOut).getTime() - new Date(checkIn).getTime();
    return Math.max(0, Math.round(diff / 86_400_000));
  }, [checkIn, checkOut]);

  const pricePerNight = room?.pricePerNight != null ? Number(room.pricePerNight) : 0;
  const currency = room?.currency ?? "USD";
  const total = nights * pricePerNight;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!hotel || !room || nights <= 0) {
      setError("Please choose valid check-in and check-out dates.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const booking = await bookingApiClient.createBooking({
        bookingType: "HOTEL",
        hotelId: hotel.id,
        hotelName: hotel.name,
        roomType: room.roomType ?? undefined,
        roomNumber: room.roomNumber ?? undefined,
        checkInDate: toApiDateTime(checkIn),
        checkOutDate: toApiDateTime(checkOut),
        price: total,
        currency,
        passengerCount: Math.max(1, Number(guests) || 1),
        specialRequests: requests.trim() || undefined,
      });

      setResult(booking);
      notifyBookingsChanged();
      notifyNotificationsChanged();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const close = () => {
    if (!submitting) onClose();
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title={result ? "Booking Reserved" : "Book Your Stay"}
      wide
    >
      {result ? (
        <div className="booking-result">
          <div className="booking-result__icon">✓</div>
          <p>
            Your stay at <strong>{hotel?.name}</strong> has been reserved.
          </p>
          <div className="booking-result__meta">
            <span>
              Booking ID: <strong>#{result.id}</strong>
            </span>
            <Badge tone="green">{result.status}</Badge>
            <span>{formatPrice(result.price, result.currency ?? currency)}</span>
          </div>
          {result.holdExpiresAt && result.status === "RESERVED" && (
            <p className="booking-result__hold">
              This room is held for you until{" "}
              {new Date(result.holdExpiresAt).toLocaleTimeString()}. You can complete
              payment anytime from the Bookings page.
            </p>
          )}
          <Button variant="secondary" onClick={onClose}>
            Done
          </Button>
        </div>
      ) : hotel && room ? (
        <form className="booking-form" onSubmit={onSubmit}>
          <div className="booking-form__summary">
            <strong>{hotel.name}</strong>
            <span>
              {room.roomType ?? "Room"}
              {room.roomNumber ? ` · Room ${room.roomNumber}` : ""}
            </span>
          </div>

          <HotelMap hotel={hotel} className="hotel-map--compact booking-form__map" />

          {error && <div className="booking-form__error">{error}</div>}

          <div className="booking-form__row">
            <Input
              label="Check-in"
              type="datetime-local"
              value={checkIn}
              onChange={(e) => setCheckIn(e.target.value)}
              required
            />
            <Input
              label="Check-out"
              type="datetime-local"
              value={checkOut}
              min={checkIn}
              onChange={(e) => setCheckOut(e.target.value)}
              required
            />
          </div>

          <div className="booking-form__row">
            <Input
              label="Guests"
              type="number"
              min={1}
              max={room.maxOccupancy ?? 10}
              value={guests}
              onChange={(e) => setGuests(e.target.value)}
            />
            <div className="booking-form__price">
              <span>
                {nights} night{nights === 1 ? "" : "s"} × {formatPrice(pricePerNight, currency)}
              </span>
              <strong>{formatPrice(total, currency)}</strong>
            </div>
          </div>

          <Textarea
            label="Special requests (optional)"
            placeholder="Late arrival, extra bed, etc."
            value={requests}
            onChange={(e) => setRequests(e.target.value)}
          />

          <div className="booking-form__actions">
            <Button type="button" variant="ghost" onClick={close} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting} disabled={submitting || nights <= 0}>
              Reserve
            </Button>
          </div>
        </form>
      ) : (
        <Spinner />
      )}
    </Modal>
  );
};
