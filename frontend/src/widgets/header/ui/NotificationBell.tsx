import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { notificationApiClient } from "../../../entities/notification/api/notificationApi";
import { orderApiClient } from "../../../entities/order/api/orderApi";
import type { AppNotification } from "../../../entities/notification/model/types";
import { NOTIFICATIONS_CHANGED_EVENT, notifyNotificationsChanged } from "../../../entities/notification/model/notificationEvents";
import type { Order } from "../../../entities/order/model/types";
import { useAuth } from "../../../features/auth/model/AuthContext";
import { formatDate, formatDateTime, formatPrice } from "../../../shared/lib/format";
import { Modal } from "../../../shared/ui/Modal";
import { Spinner } from "../../../shared/ui/Spinner";
import { Badge } from "../../../shared/ui/Badge";
import bellIcon from "../../../shared/images/bell.png";
import "./NotificationBell.scss";

const POLL_INTERVAL_MS = 30_000;
const MAX_ITEMS = 8;

type DetailsMode = "payment" | "order";

interface DetailsState {
  mode: DetailsMode;
  order: Order | null;
  loading: boolean;
  error: string | null;
}

const isPaymentNotification = (n: AppNotification) =>
  (n.type ?? "").startsWith("PAYMENT");

const orderIdOf = (n: AppNotification): number | null => {
  const id = Number(n.bookingId);
  return n.bookingId != null && Number.isFinite(id) ? id : null;
};

const DetailRow = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="notif-details__row">
    <span className="notif-details__label">{label}</span>
    <span className="notif-details__value">{value ?? "—"}</span>
  </div>
);

export const NotificationBell = () => {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [unread, setUnread] = useState(0);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [open, setOpen] = useState(false);
  const [details, setDetails] = useState<DetailsState | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const refresh = useCallback(async () => {
    if (!user) return;
    try {
      const [count, list] = await Promise.all([
        notificationApiClient.getUnreadCount(user.id),
        notificationApiClient.getByUser(user.id),
      ]);
      setUnread(count);
      setItems(
        [...list]
        .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""))
        .slice(0, MAX_ITEMS),
      );
    } catch {
    }
  }, [user]);

  useEffect(() => {
    if (!isAuthenticated || !user) return;
    void refresh();
    const timer = setInterval(() => void refresh(), POLL_INTERVAL_MS);
    const onNotificationsChanged = () => {
      void refresh();
      setTimeout(() => void refresh(), 6000);
    };
    window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, onNotificationsChanged);
    return () => {
      clearInterval(timer);
      window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, onNotificationsChanged);
    };
  }, [isAuthenticated, user, refresh]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent | PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  if (!isAuthenticated || !user) return null;

  const onBellClick = () => {
    setOpen((v) => !v);
    if (!open) void refresh();
  };

  const markRead = async (n: AppNotification) => {
    if (n.read) return;
    setItems((prev) => prev.map((i) => (i.id === n.id ? { ...i, read: true } : i)));
    setUnread((c) => Math.max(0, c - 1));
    try {
      await notificationApiClient.markAsRead(n.id);
      notifyNotificationsChanged();
    } catch {
      void refresh();
    }
  };

  const onItemClick = (n: AppNotification) => {
    void markRead(n);
  };

  const openDetails = async (n: AppNotification, mode: DetailsMode) => {
    const orderId = orderIdOf(n);
    void markRead(n);
    if (orderId == null) return;
    setDetails({ mode, order: null, loading: true, error: null });
    try {
      const order = await orderApiClient.getOrderById(orderId);
      setDetails({ mode, order, loading: false, error: null });
    } catch {
      setDetails({
        mode,
        order: null,
        loading: false,
        error: "Could not load order details. The order may have been removed.",
      });
    }
  };

  const closeDetails = () => setDetails(null);

  const goToOrder = (n: AppNotification) => {
    void markRead(n);
    setOpen(false);
    navigate("/bookings");
  };

  return (
    <>
      <div className="notif-bell" ref={containerRef}>
        <button
          type="button"
          className="notif-bell__button"
          aria-label="Notifications"
          onClick={onBellClick}
        >
          <img src={bellIcon} alt="" width={20} height={20} />
          {unread > 0 && (
            <span className="notif-bell__badge">{unread > 9 ? "9+" : unread}</span>
          )}
        </button>

        {open && (
          <div className="notif-bell__dropdown">
            <div className="notif-bell__header">Notifications</div>
            {items.length === 0 ? (
              <div className="notif-bell__empty">No notifications yet</div>
            ) : (
              <ul className="notif-bell__list">
                {items.map((n) => {
                  const payment = isPaymentNotification(n);
                  const hasOrder = payment && orderIdOf(n) != null;
                  return (
                    <li key={n.id}>
                      <div
                        className={`notif-bell__item ${n.read ? "" : "notif-bell__item--unread"}`}
                      >
                        <button
                          type="button"
                          className="notif-bell__item-main"
                          onClick={() => onItemClick(n)}
                        >
                          <span className="notif-bell__item-title">
                            {n.subject ?? n.type ?? "Notification"}
                          </span>
                          {n.content && (
                            <span className="notif-bell__item-content">{n.content}</span>
                          )}
                          <span className="notif-bell__item-time">
                            {formatDateTime(n.createdAt)}
                          </span>
                        </button>
                        {hasOrder && (
                          <div className="notif-bell__item-actions">
                            <button
                              type="button"
                              className="notif-bell__item-action notif-bell__item-action--primary"
                              onClick={() => goToOrder(n)}
                            >
                              View orders
                            </button>
                            <button
                              type="button"
                              className="notif-bell__item-action"
                              onClick={() => void openDetails(n, "payment")}
                            >
                              Payment details
                            </button>
                            <button
                              type="button"
                              className="notif-bell__item-action"
                              onClick={() => void openDetails(n, "order")}
                            >
                              Order details
                            </button>
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            <button
              type="button"
              className="notif-bell__view-all"
              onClick={() => {
                setOpen(false);
                navigate("/notifications");
              }}
            >
              View all notifications
            </button>
          </div>
        )}
      </div>

      <Modal
        open={details !== null}
        onClose={closeDetails}
        title={
          details?.mode === "payment" ? "Payment details" : "Order details"
        }
      >
        {details?.loading && <Spinner />}
        {details?.error && <div className="notif-details__error">{details.error}</div>}
        {details?.order && details.mode === "payment" && (
          <div className="notif-details">
            <DetailRow label="Order ID" value={`#${details.order.id}`} />
            <DetailRow
              label="Amount"
              value={formatPrice(details.order.amount, details.order.currency ?? "USD")}
            />
            <DetailRow
              label="Payment status"
              value={
                <Badge
                  tone={
                    details.order.paymentStatus === "COMPLETED"
                      ? "green"
                      : details.order.paymentStatus === "FAILED"
                        ? "red"
                        : "amber"
                  }
                >
                  {details.order.paymentStatus}
                </Badge>
              }
            />
            <DetailRow label="Payment method" value={details.order.paymentMethod} />
            <DetailRow label="Transaction ID" value={details.order.transactionId} />
            <DetailRow label="Payment reference" value={details.order.paymentReference} />
            <DetailRow label="Payment date" value={formatDateTime(details.order.paymentDate)} />
            {details.order.failureReason && (
              <DetailRow label="Failure reason" value={details.order.failureReason} />
            )}
          </div>
        )}
        {details?.order && details.mode === "order" && (
          <div className="notif-details">
            <DetailRow label="Order ID" value={`#${details.order.id}`} />
            <DetailRow label="Booking ID" value={details.order.bookingId} />
            <DetailRow label="User ID" value={details.order.userId} />
            {details.order.travelAgentId != null && (
              <DetailRow label="Travel agent ID" value={details.order.travelAgentId} />
            )}
            <DetailRow
              label="Amount"
              value={formatPrice(details.order.amount, details.order.currency ?? "USD")}
            />
            <DetailRow
              label="Payment status"
              value={
                <Badge
                  tone={
                    details.order.paymentStatus === "COMPLETED"
                      ? "green"
                      : details.order.paymentStatus === "FAILED"
                        ? "red"
                        : "amber"
                  }
                >
                  {details.order.paymentStatus}
                </Badge>
              }
            />
            <DetailRow label="Created" value={formatDate(details.order.createdAt)} />
            <DetailRow label="Updated" value={formatDate(details.order.updatedAt)} />
          </div>
        )}
      </Modal>
    </>
  );
};
