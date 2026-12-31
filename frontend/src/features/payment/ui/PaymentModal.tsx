import { useEffect, useState, type FormEvent } from "react";
import { Modal } from "../../../shared/ui/Modal";
import { Button } from "../../../shared/ui/Button";
import { Input } from "../../../shared/ui/Input";
import { Badge } from "../../../shared/ui/Badge";
import { orderApiClient } from "../../../entities/order/api/orderApi";
import type { Booking } from "../../../entities/booking/model/types";
import type { Order } from "../../../entities/order/model/types";
import { notifyBookingsChanged } from "../../../entities/booking/model/bookingEvents";
import { notifyNotificationsChanged } from "../../../entities/notification/model/notificationEvents";
import { errorMessage } from "../../../shared/lib/error";
import { formatPrice } from "../../../shared/lib/format";
import "./PaymentModal.scss";

interface PaymentModalProps {
  open: boolean;
  onClose: () => void;
  booking: Booking | null;
  onPaid: () => void;
}

const MOCK_CARD = {
  cardNumber: "4242 4242 4242 4242",
  expiryDate: "12/28",
  cvv: "123",
  cardHolderName: "Demo User",
};

export const PaymentModal = ({ open, onClose, booking, onPaid }: PaymentModalProps) => {
  const [cardNumber, setCardNumber] = useState(MOCK_CARD.cardNumber);
  const [expiryDate, setExpiryDate] = useState(MOCK_CARD.expiryDate);
  const [cvv, setCvv] = useState(MOCK_CARD.cvv);
  const [cardHolderName, setCardHolderName] = useState(MOCK_CARD.cardHolderName);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Order | null>(null);

  useEffect(() => {
    if (open) {
      setCardNumber(MOCK_CARD.cardNumber);
      setExpiryDate(MOCK_CARD.expiryDate);
      setCvv(MOCK_CARD.cvv);
      setCardHolderName(MOCK_CARD.cardHolderName);
      setError(null);
      setResult(null);
    }
  }, [open]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!booking) return;
    setSubmitting(true);
    setError(null);
    try {
      const order = await orderApiClient.payBooking({
        bookingId: booking.id,
        paymentMethod: "CARD",
      });
      setResult(order);
      notifyBookingsChanged();
      notifyNotificationsChanged();
      onPaid();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const close = () => {
    if (!submitting) onClose();
  };

  const paid = result?.paymentStatus === "COMPLETED";

  return (
    <Modal
      open={open}
      onClose={close}
      title={result ? "Payment Result" : "Complete Payment"}
      wide
    >
      {result ? (
        <div className="payment-result">
          <div className={`payment-result__icon ${paid ? "payment-result__icon--success" : "payment-result__icon--failed"}`}>
            {paid ? "✓" : "✕"}
          </div>
          <p>
            {paid
              ? `Payment for booking #${booking?.id} was successful.`
              : `Payment for booking #${booking?.id} failed.`}
          </p>
          <div className="payment-result__meta">
            <span>
              Order ID: <strong>#{result.id}</strong>
            </span>
            <Badge tone={paid ? "green" : "red"}>{result.paymentStatus}</Badge>
            {result.paymentReference && <span>Ref: {result.paymentReference}</span>}
            {result.failureReason && <span>{result.failureReason}</span>}
          </div>
          <Button variant="secondary" onClick={onClose}>
            Done
          </Button>
        </div>
      ) : booking ? (
        <form className="payment-form" onSubmit={onSubmit}>
          <div className="payment-form__summary">
            <strong>Booking #{booking.id}</strong>
            <span>{booking.bookingType}</span>
            {booking.hotelName && <span>{booking.hotelName}</span>}
            <strong>{formatPrice(booking.price, booking.currency ?? "USD")}</strong>
          </div>

          <p className="payment-form__note">
            This is a simulated payment — no real card will be charged. The details
            below are mock data for testing purposes.
          </p>

          {error && <div className="payment-form__error">{error}</div>}

          <div className="payment-form__row">
            <Input
              label="Card number"
              value={cardNumber}
              onChange={(e) => setCardNumber(e.target.value)}
              placeholder="4242 4242 4242 4242"
              inputMode="numeric"
              required
            />
            <Input
              label="Card holder"
              value={cardHolderName}
              onChange={(e) => setCardHolderName(e.target.value)}
              required
            />
          </div>

          <div className="payment-form__row">
            <Input
              label="Expiry date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              placeholder="MM/YY"
              required
            />
            <Input
              label="CVV"
              value={cvv}
              onChange={(e) => setCvv(e.target.value)}
              placeholder="123"
              inputMode="numeric"
              required
            />
          </div>

          <div className="payment-form__review">
            <span>You are paying</span>
            <strong>{formatPrice(booking.price, booking.currency ?? "USD")}</strong>
          </div>

          <div className="payment-form__actions">
            <Button type="button" variant="ghost" onClick={close} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting} disabled={submitting}>
              Pay {formatPrice(booking.price, booking.currency ?? "USD")}
            </Button>
          </div>
        </form>
      ) : null}
    </Modal>
  );
};
