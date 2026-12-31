import { useCallback, useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { notificationApiClient } from "../../../entities/notification/api/notificationApi";
import { orderApiClient } from "../../../entities/order/api/orderApi";
import type { AppNotification } from "../../../entities/notification/model/types";
import { notifyNotificationsChanged } from "../../../entities/notification/model/notificationEvents";
import type { Order } from "../../../entities/order/model/types";
import { useAuth } from "../../../features/auth/model/AuthContext";
import { formatDate, formatDateTime, formatPrice } from "../../../shared/lib/format";
import { Modal } from "../../../shared/ui/Modal";
import { Spinner } from "../../../shared/ui/Spinner";
import { Badge } from "../../../shared/ui/Badge";
import { EmptyState } from "../../../shared/ui/EmptyState";
import { Header } from "../../../widgets/header/ui/Header";
import { Footer } from "../../../widgets/footer/ui/Footer";
import "./NotificationsPage.scss";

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
  <div className="notif-page__detail-row">
    <span className="notif-page__detail-label">{label}</span>
    <span className="notif-page__detail-value">{value ?? "—"}</span>
  </div>
);

const paymentStatusTone = (status: Order["paymentStatus"]) =>
  status === "COMPLETED" ? "green" : status === "FAILED" ? "red" : "amber";

export const NotificationsPage = () => {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [details, setDetails] = useState<DetailsState | null>(null);

  const refresh = useCallback(async () => {
    if (!user) return;
    try {
      const list = await notificationApiClient.getByUser(user.id);
      setItems(
        [...list].sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? "")),
      );
    } catch {
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  if (!isAuthenticated || !user) return null;

  if (user.role === "ADMIN") {
    return <Navigate to="/admin" replace />;
  }

  if (user.role === "MANAGER") {
    return <Navigate to="/manager" replace />;
  }

  if (user.role === "TRAVEL_AGENT") {
    return <Navigate to="/agent" replace />;
  }

  const markRead = async (n: AppNotification) => {
    if (n.read) return;
    setItems((prev) => prev.map((i) => (i.id === n.id ? { ...i, read: true } : i)));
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

  const goToOrders = (n: AppNotification) => {
    void markRead(n);
    navigate("/bookings");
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

  return (
    <>
      <Header />
      <main className="page notif-page">
      <h1 className="notif-page__title">Notifications</h1>

      {loading ? (
        <Spinner />
      ) : items.length === 0 ? (
        <EmptyState
          title="No notifications yet"
          description="Booking updates, payment receipts and order confirmations will appear here."
        />
      ) : (
        <ul className="notif-page__list">
          {items.map((n) => {
            const payment = isPaymentNotification(n);
            const hasOrder = payment && orderIdOf(n) != null;
            return (
              <li key={n.id}>
                <div
                  className={`notif-page__item ${n.read ? "" : "notif-page__item--unread"}`}
                >
                  <button
                    type="button"
                    className="notif-page__item-main"
                    onClick={() => onItemClick(n)}
                  >
                    <span className="notif-page__item-title">
                      {n.subject ?? n.type ?? "Notification"}
                    </span>
                    {n.content && (
                      <span className="notif-page__item-content">{n.content}</span>
                    )}
                    <span className="notif-page__item-time">
                      {formatDateTime(n.createdAt)}
                    </span>
                  </button>
                  {hasOrder && (
                    <div className="notif-page__item-actions">
                      <button
                        type="button"
                        className="notif-page__item-action notif-page__item-action--primary"
                        onClick={() => goToOrders(n)}
                      >
                        View orders
                      </button>
                      <button
                        type="button"
                        className="notif-page__item-action"
                        onClick={() => void openDetails(n, "payment")}
                      >
                        Payment details
                      </button>
                      <button
                        type="button"
                        className="notif-page__item-action"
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

      <Modal
        open={details !== null}
        onClose={closeDetails}
        title={details?.mode === "payment" ? "Payment details" : "Order details"}
      >
        {details?.loading && <Spinner />}
        {details?.error && <div className="notif-page__detail-error">{details.error}</div>}
        {details?.order && details.mode === "payment" && (
          <div className="notif-page__details">
            <DetailRow label="Order ID" value={`#${details.order.id}`} />
            <DetailRow
              label="Amount"
              value={formatPrice(details.order.amount, details.order.currency ?? "USD")}
            />
            <DetailRow
              label="Payment status"
              value={
                <Badge tone={paymentStatusTone(details.order.paymentStatus)}>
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
          <div className="notif-page__details">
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
                <Badge tone={paymentStatusTone(details.order.paymentStatus)}>
                  {details.order.paymentStatus}
                </Badge>
              }
            />
            <DetailRow label="Created" value={formatDate(details.order.createdAt)} />
            <DetailRow label="Updated" value={formatDate(details.order.updatedAt)} />
          </div>
        )}
      </Modal>
      </main>
      <Footer />
    </>
  );
};
