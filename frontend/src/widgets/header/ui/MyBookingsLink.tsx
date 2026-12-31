import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { bookingApiClient } from "../../../entities/booking/api/bookingApi";
import { orderApiClient } from "../../../entities/order/api/orderApi";
import { BOOKINGS_CHANGED_EVENT } from "../../../entities/booking/model/bookingEvents";
import { useAuth } from "../../../features/auth/model/AuthContext";

const POLL_INTERVAL_MS = 30_000;

interface MyBookingsLinkProps {
  className: string;
  onClick?: () => void;
}

export const MyBookingsLink = ({ className, onClick }: MyBookingsLinkProps) => {
  const { user, isAuthenticated } = useAuth();
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    if (!isAuthenticated || !user) {
      setPendingCount(0);
      return;
    }

    let cancelled = false;
    const load = async () => {
      try {
        const [bookings, orders] = await Promise.all([
          bookingApiClient.getMyBookings(),
          orderApiClient.getMyOrders().catch(() => []),
        ]);
        if (cancelled) return;
        const paidBookingIds = new Set(
          orders.filter((o) => o.paymentStatus === "COMPLETED").map((o) => o.bookingId),
        );
        setPendingCount(
          bookings.filter(
            (b) => b.status === "RESERVED" && !paidBookingIds.has(b.id),
          ).length,
        );
      } catch {
      }
    };

    void load();
    const timer = setInterval(() => void load(), POLL_INTERVAL_MS);
    const onBookingsChanged = () => void load();
    window.addEventListener(BOOKINGS_CHANGED_EVENT, onBookingsChanged);
    return () => {
      cancelled = true;
      clearInterval(timer);
      window.removeEventListener(BOOKINGS_CHANGED_EVENT, onBookingsChanged);
    };
  }, [isAuthenticated, user]);

  return (
    <Link to="/bookings" className={className} onClick={onClick}>
      My Bookings
      {pendingCount > 0 && (
        <span className="header__nav-badge">
          {pendingCount > 9 ? "9+" : pendingCount}
        </span>
      )}
    </Link>
  );
};
