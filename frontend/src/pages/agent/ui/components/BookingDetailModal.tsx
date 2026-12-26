import type { Booking } from "../../../../entities/booking/model/types";
import type { Order } from "../../../../entities/order/model/types";
import { formatDateTime, formatPrice } from "../../../../shared/lib/format";
import { Modal } from "../../../../shared/ui/Modal";
import { BookingStatusBadge, PaymentStatusBadge } from "../../../admin/ui/components/AdminUI";

interface BookingDetailModalProps {
  booking: Booking | null;
  clientName: string;
  destination: string;
  order?: Order;
  onClose: () => void;
}

export const BookingDetailModal = ({
  booking,
  clientName,
  destination,
  order,
  onClose,
}: BookingDetailModalProps) => (
  <Modal open={booking !== null} onClose={onClose} title={`Booking #${booking?.id ?? ""}`} wide>
    {booking && (
      <div className="admin-detail">
        <div className="admin-detail__row"><span>Reference</span><strong>#{booking.id}</strong></div>
        <div className="admin-detail__row"><span>Customer</span><strong>{clientName}</strong></div>
        <div className="admin-detail__row"><span>Type</span><strong>{booking.bookingType}</strong></div>
        {booking.bookingType === "HOTEL" && (
          <>
            <div className="admin-detail__row"><span>Hotel</span><strong>{booking.hotelName ?? `#${booking.hotelId ?? "—"}`}</strong></div>
            <div className="admin-detail__row"><span>Destination</span><strong>{destination}</strong></div>
            <div className="admin-detail__row"><span>Room</span><strong>{[booking.roomType, booking.roomNumber].filter(Boolean).join(" · ") || "—"}</strong></div>
            <div className="admin-detail__row"><span>Check-in</span><strong>{formatDateTime(booking.checkInDate)}</strong></div>
            <div className="admin-detail__row"><span>Check-out</span><strong>{formatDateTime(booking.checkOutDate)}</strong></div>
          </>
        )}
        {booking.bookingType === "FLIGHT" && (
          <>
            <div className="admin-detail__row"><span>Flight</span><strong>{[booking.airline, booking.flightNumber].filter(Boolean).join(" ") || "—"}</strong></div>
            <div className="admin-detail__row"><span>Route</span><strong>{[booking.originCity, booking.destinationCity].filter(Boolean).join(" → ") || "—"}</strong></div>
            <div className="admin-detail__row"><span>Departure</span><strong>{formatDateTime(booking.departureDate)}</strong></div>
            <div className="admin-detail__row"><span>Arrival</span><strong>{formatDateTime(booking.arrivalDate)}</strong></div>
          </>
        )}
        {booking.bookingType === "TAXI" && (
          <>
            <div className="admin-detail__row"><span>Pickup</span><strong>{booking.taxiPickupAddress ?? "—"}</strong></div>
            <div className="admin-detail__row"><span>Destination</span><strong>{booking.taxiDestinationAddress ?? "—"}</strong></div>
          </>
        )}
        <div className="admin-detail__row"><span>Travellers</span><strong>{booking.passengerCount ?? "—"}</strong></div>
        {(booking.travelerFirstName || booking.travelerLastName) && (
          <div className="admin-detail__row"><span>Lead traveller</span><strong>{[booking.travelerFirstName, booking.travelerLastName].filter(Boolean).join(" ")}</strong></div>
        )}
        {booking.travelerEmail && <div className="admin-detail__row"><span>Traveller email</span><strong>{booking.travelerEmail}</strong></div>}
        {booking.travelerPhone && <div className="admin-detail__row"><span>Traveller phone</span><strong>{booking.travelerPhone}</strong></div>}
        <div className="admin-detail__row"><span>Price</span><strong>{formatPrice(booking.price, booking.currency ?? "USD")}</strong></div>
        <div className="admin-detail__row"><span>Status</span><BookingStatusBadge status={booking.status} /></div>
        {order && (
          <div className="admin-detail__row"><span>Payment</span><PaymentStatusBadge status={order.paymentStatus} /></div>
        )}
        <div className="admin-detail__row"><span>Booked</span><strong>{formatDateTime(booking.bookingDate ?? booking.createdAt)}</strong></div>
        {booking.specialRequests && (
          <div className="admin-detail__row"><span>Requests</span><strong>{booking.specialRequests}</strong></div>
        )}
      </div>
    )}
  </Modal>
);
