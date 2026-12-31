import { useCallback, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../../../features/auth/model/AuthContext";
import { Header } from "../../../widgets/header/ui/Header";
import { Footer } from "../../../widgets/footer/ui/Footer";
import { bookingApiClient } from "../../../entities/booking/api/bookingApi";
import { orderApiClient } from "../../../entities/order/api/orderApi";
import type { Booking, BookingStatus } from "../../../entities/booking/model/types";
import type { Order } from "../../../entities/order/model/types";
import { BookingCard } from "../../../entities/booking/ui/BookingCard";
import { PaymentModal } from "../../../features/payment/ui/PaymentModal";
import { BOOKINGS_CHANGED_EVENT } from "../../../entities/booking/model/bookingEvents";
import { notifyNotificationsChanged } from "../../../entities/notification/model/notificationEvents";
import { SectionHeading } from "../../../shared/ui/SectionHeading";
import { Button } from "../../../shared/ui/Button";
import { Badge } from "../../../shared/ui/Badge";
import { Spinner } from "../../../shared/ui/Spinner";
import { EmptyState } from "../../../shared/ui/EmptyState";
import { Modal } from "../../../shared/ui/Modal";
import { errorMessage } from "../../../shared/lib/error";
import "./BookingsPage.scss";

type StatusFilter = "ALL" | BookingStatus;

const FILTERS: StatusFilter[] = [
  "ALL",
  "RESERVED",
  "PAID",
  "CONFIRMED",
  "COMPLETED",
  "CANCELLED",
];

const STATUS_ORDER: BookingStatus[] = [
  "RESERVED",
  "CONFIRMED",
  "PAID",
  "COMPLETED",
  "CANCELLED",
];

const statusRank = (status: BookingStatus) => {
  const index = STATUS_ORDER.indexOf(status);
  return index === -1 ? STATUS_ORDER.length : index;
};

const cancellable = (s: BookingStatus) => s === "RESERVED" || s === "PAID";

export const BookingsPage = () => {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<StatusFilter>("ALL");
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [payBooking, setPayBooking] = useState<Booking | null>(null);
  const [confirmCancel, setConfirmCancel] = useState<Booking | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [b, o] = await Promise.all([
        bookingApiClient.getMyBookings(),
        orderApiClient.getMyOrders().catch(() => [] as Order[]),
      ]);
      setBookings(b);
      setOrders(o);
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    void load();
    const onBookingsChanged = () => void load();
    window.addEventListener(BOOKINGS_CHANGED_EVENT, onBookingsChanged);
    return () => window.removeEventListener(BOOKINGS_CHANGED_EVENT, onBookingsChanged);
  }, [load]);

  const filtered = (bookings ?? [])
    .filter((b) => filter === "ALL" || b.status === filter)
    .sort((a, b) => statusRank(a.status) - statusRank(b.status));

  const orderByBooking = new Map(orders.map((o) => [o.bookingId, o]));

  const doCancel = async () => {
    if (!confirmCancel) return;
    setCancellingId(confirmCancel.id);
    setActionError(null);
    try {
      await bookingApiClient.cancelBooking(confirmCancel.id);
      setConfirmCancel(null);
      window.dispatchEvent(new Event(BOOKINGS_CHANGED_EVENT));
      notifyNotificationsChanged();
      await load();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setCancellingId(null);
    }
  };

  const doPay = async () => {
    await load();
  };

  if (user?.role === "ADMIN") {
    return <Navigate to="/admin" replace />;
  }

  if (user?.role === "MANAGER") {
    return <Navigate to="/manager" replace />;
  }

  if (user?.role === "TRAVEL_AGENT") {
    return <Navigate to="/agent/bookings" replace />;
  }

  return (
    <>
      <Header />
      <main className="page bookings-page">
        <SectionHeading
          title="My Bookings"
          description="All your hotel, flight and taxi bookings with their current status."
        />

        {error && <EmptyState title="Could not load bookings" description={error} />}
        {!error && bookings === null && <Spinner label="Loading bookings…" />}

        {bookings !== null && (
          <>
            <div className="bookings-page__filters">
              {FILTERS.map((f) => (
                <button
                  key={f}
                  type="button"
                  className={`bookings-page__chip ${filter === f ? "bookings-page__chip--active" : ""}`}
                  onClick={() => setFilter(f)}
                >
                  {f === "ALL" ? "All" : f}
                </button>
              ))}
            </div>

            {actionError && !confirmCancel && (
              <div className="bookings-page__error bookings-page__page-error">{actionError}</div>
            )}

            {filtered.length === 0 ? (
              <EmptyState
                title="No bookings"
                description={
                  filter === "ALL"
                    ? "You haven't made any bookings yet. Explore destinations to plan your trip."
                    : `No bookings with status "${filter}".`
                }
              />
            ) : (
              <div className="bookings-page__grid">
                {filtered.map((booking) => {
                  const order = booking.id != null ? orderByBooking.get(booking.id) : undefined;
                  return (
                    <BookingCard
                      key={booking.id}
                      booking={booking}
                      actions={
                        <>
                          {order && (
                            <Badge
                              tone={
                                order.paymentStatus === "COMPLETED"
                                  ? "green"
                                  : order.paymentStatus === "FAILED"
                                    ? "red"
                                    : "amber"
                              }
                            >
                              Payment: {order.paymentStatus}
                            </Badge>
                          )}
                          {booking.status === "RESERVED" && !order && (
                            <Button
                              size="sm"
                              onClick={() => {
                                setActionError(null);
                                setPayBooking(booking);
                              }}
                            >
                              Pay
                            </Button>
                          )}
                          {cancellable(booking.status) && (
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => {
                                setActionError(null);
                                setConfirmCancel(booking);
                              }}
                            >
                              Cancel
                            </Button>
                          )}
                        </>
                      }
                    />
                  );
                })}
              </div>
            )}
          </>
        )}
      </main>
      <Footer />

      <Modal
        open={confirmCancel !== null}
        onClose={() => setConfirmCancel(null)}
        title="Cancel booking"
      >
        {confirmCancel && (
          <div className="bookings-page__confirm">
            <p>
              Are you sure you want to cancel booking{" "}
              <strong>#{confirmCancel.id}</strong>? This action cannot be undone.
            </p>
            {actionError && <div className="bookings-page__error">{actionError}</div>}
            <div className="bookings-page__confirm-actions">
              <Button variant="ghost" onClick={() => setConfirmCancel(null)}>
                Keep booking
              </Button>
              <Button
                variant="danger"
                loading={cancellingId === confirmCancel.id}
                onClick={() => void doCancel()}
              >
                Yes, cancel
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <PaymentModal
        open={payBooking !== null}
        onClose={() => setPayBooking(null)}
        booking={payBooking}
        onPaid={() => void doPay()}
      />
    </>
  );
};
