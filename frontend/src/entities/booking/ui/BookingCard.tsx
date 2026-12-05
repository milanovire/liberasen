import type { Booking, BookingStatus, BookingType } from "../model/types";
import { Badge } from "../../../shared/ui/Badge";
import { formatDate, formatPrice } from "../../../shared/lib/format";
import "./BookingCard.scss";

const statusTone: Record<BookingStatus, "green" | "blue" | "amber" | "red" | "gray"> = {
  RESERVED: "amber",
  PAID: "blue",
  CONFIRMED: "green",
  CANCELLED: "red",
  COMPLETED: "gray",
};

const typeLabels: Record<BookingType, string> = {
  HOTEL: "Hotel",
  FLIGHT: "Flight",
  TAXI: "Taxi",
};

const bookingTitle = (b: Booking): string => {
  if (b.bookingType === "HOTEL") return b.hotelName ?? "Hotel booking";
  if (b.bookingType === "FLIGHT") {
    return [b.airline, b.flightNumber].filter(Boolean).join(" ") || "Flight booking";
  }
  return "Taxi booking";
};

interface BookingCardProps {
  booking: Booking;
  actions?: React.ReactNode;
}

export const BookingCard = ({ booking, actions }: BookingCardProps) => {
  const detail =
    booking.bookingType === "HOTEL"
      ? [booking.roomType, booking.roomNumber ? `Room ${booking.roomNumber}` : null]
          .filter(Boolean)
          .join(" · ")
      : booking.bookingType === "FLIGHT"
        ? [booking.originCity, booking.destinationCity].filter(Boolean).join(" → ")
        : [booking.taxiPickupAddress, booking.taxiDestinationAddress]
            .filter(Boolean)
            .join(" → ");

  const dates =
    booking.bookingType === "HOTEL"
      ? `${formatDate(booking.checkInDate)} – ${formatDate(booking.checkOutDate)}` : booking.bookingType === "FLIGHT" ? `${formatDate(booking.departureDate)} – ${formatDate(booking.arrivalDate)}`: formatDate(booking.bookingDate);

  return (
    <article className="booking-card">
      <div className="booking-card__header">
        <span className="booking-card__type">{typeLabels[booking.bookingType]}</span>
        <Badge tone={statusTone[booking.status] ?? "gray"}>{booking.status}</Badge>
      </div>
      <h3 className="booking-card__title">{bookingTitle(booking)}</h3>
      {detail && <p className="booking-card__detail">{detail}</p>}
      <p className="booking-card__dates">{dates}</p>
      <div className="booking-card__footer">
        <span className="booking-card__price">
          {formatPrice(booking.price, booking.currency ?? "USD")}
        </span>
        <span className="booking-card__id">#{booking.id}</span>
      </div>
      {actions && <div className="booking-card__actions">{actions}</div>}
    </article>
  );
};
