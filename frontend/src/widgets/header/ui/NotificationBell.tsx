import { useCallback, useEffect, useRef, useState } from "react";
import { notificationApiClient } from "../../../entities/notification/api/notificationApi";
import type { AppNotification } from "../../../entities/notification/model/types";
import { useAuth } from "../../../features/auth/model/AuthContext";
import { formatDateTime } from "../../../shared/lib/format";
import bellIcon from "../../../shared/images/bell.png";
import "./NotificationBell.scss";

const POLL_INTERVAL_MS = 30_000;
const MAX_ITEMS = 8;

export const NotificationBell = () => {
  const { user, isAuthenticated } = useAuth();
  const [unread, setUnread] = useState(0);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [open, setOpen] = useState(false);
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
    return () => clearInterval(timer);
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

  const onItemClick = async (n: AppNotification) => {
    if (!n.read) {
      setItems((prev) => prev.map((i) => (i.id === n.id ? { ...i, read: true } : i)));
      setUnread((c) => Math.max(0, c - 1));
      try {
        await notificationApiClient.markAsRead(n.id);
      } catch {
        void refresh();
      }
    }
  };

  return (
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
              {items.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    className={`notif-bell__item ${n.read ? "" : "notif-bell__item--unread"}`}
                    onClick={() => void onItemClick(n)}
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
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};
