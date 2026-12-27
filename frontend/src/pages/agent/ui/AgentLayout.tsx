import { useCallback, useEffect, useRef, useState } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useAuth } from "../../../features/auth/model/AuthContext";
import { notificationApiClient } from "../../../entities/notification/api/notificationApi";
import type { AppNotification } from "../../../entities/notification/model/types";
import { Avatar } from "../../../shared/ui/Avatar";
import { Modal } from "../../../shared/ui/Modal";
import { formatDateTime } from "../../../shared/lib/format";
import iconBack from "../../../shared/images/back.png";
import iconBell from "../../../shared/images/bell.png";
import iconLogout from "../../../shared/images/logout.png";
import hamburgerIcon from "../../../shared/icons/hamburger_menu.png";
import { AGENT_SECTIONS } from "../model/sections";
import { useQuickAccess } from "../model/useQuickAccess";
import "./AgentLayout.scss";

const NotificationBell = ({ userId }: { userId: number }) => {
  const [unread, setUnread] = useState(0);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    const [count, list] = await Promise.all([
      notificationApiClient.getUnreadCount(userId).catch(() => 0),
      notificationApiClient.getByUser(userId).catch(() => [] as AppNotification[]),
    ]);
    setUnread(count);
    setItems(
      [...list]
        .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""))
        .slice(0, 6),
    );
  }, [userId]);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 60000);
    return () => clearInterval(timer);
  }, [load]);

  useEffect(() => {
    const onClick = (e: MouseEvent | PointerEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("pointerdown", onClick);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("pointerdown", onClick);
    };
  }, []);

  const markRead = async (n: AppNotification) => {
    if (!n.read && n.id) {
      await notificationApiClient.markAsRead(n.id).catch(() => {});
      setUnread((c) => Math.max(0, c - 1));
      setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
    }
  };

  return (
    <div className="agent-bell" ref={boxRef}>
      <button
        type="button"
        className="agent-bell__button"
        aria-label="Notifications"
        onClick={() => {
          setOpen((v) => !v);
          if (!open) void load();
        }}
      >
        <img src={iconBell} alt="" />
        {unread > 0 && <span className="agent-bell__badge">{unread > 99 ? "99+" : unread}</span>}
      </button>
      {open && (
        <div className="agent-bell__dropdown">
          <div className="agent-bell__title">Notifications</div>
          {items.length === 0 ? (
            <div className="agent-bell__empty">No notifications yet.</div>
          ) : (
            <ul className="agent-bell__list">
              {items.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    className={`agent-bell__item ${n.read ? "" : "agent-bell__item--unread"}`}
                    onClick={() => void markRead(n)}
                  >
                    <strong>{n.subject ?? n.type ?? "Notification"}</strong>
                    {n.content && <span>{n.content}</span>}
                    <small>{formatDateTime(n.createdAt)}</small>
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

const CustomizeNavModal = ({
  open,
  onClose,
  nav,
}: {
  open: boolean;
  onClose: () => void;
  nav: ReturnType<typeof useQuickAccess>;
}) => {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);

  const quickIds = nav.quickSections.map((s) => s.id);

  const onDrop = (index: number) => {
    if (dragIndex !== null) nav.reorderQuick(dragIndex, index);
    setDragIndex(null);
    setDropIndex(null);
  };

  return (
    <Modal open={open} onClose={onClose} title="Customize navigation" wide>
      <div className="agent-customize">
        <div className="agent-customize__col">
          <h4 className="agent-customize__heading">Quick Access</h4>
          <p className="agent-customize__hint">
            These sections appear in your sidebar. Drag to reorder.
          </p>
          <ul className="agent-customize__list">
            {nav.quickSections.map((s, i) => (
              <li
                key={s.id}
                className={`agent-customize__item ${dropIndex === i ? "agent-customize__item--drop" : ""}`}
                draggable
                onDragStart={() => setDragIndex(i)}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDropIndex(i);
                }}
                onDragLeave={() => setDropIndex((v) => (v === i ? null : v))}
                onDrop={() => onDrop(i)}
                onDragEnd={() => {
                  setDragIndex(null);
                  setDropIndex(null);
                }}
              >
                <img className="agent-customize__icon" src={s.icon} alt="" />
                <span className="agent-customize__label">{s.label}</span>
                <span className="agent-customize__controls">
                  <button
                    type="button"
                    aria-label={`Move ${s.label} up`}
                    disabled={i === 0}
                    onClick={() => nav.moveQuick(s.id, -1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${s.label} down`}
                    disabled={i === quickIds.length - 1}
                    onClick={() => nav.moveQuick(s.id, 1)}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${s.label} from Quick Access`}
                    disabled={nav.quickSections.length <= 1}
                    onClick={() => nav.removeFromQuick(s.id)}
                  >
                    ×
                  </button>
                </span>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="agent-customize__reset"
            onClick={nav.resetToDefault}
          >
            Reset to recommended
          </button>
        </div>

        <div className="agent-customize__col">
          <h4 className="agent-customize__heading">All sections</h4>
          <p className="agent-customize__hint">
            Add sections to Quick Access or keep them in the More menu.
          </p>
          <ul className="agent-customize__list">
            {AGENT_SECTIONS.map((s) => {
              const inQuick = nav.isQuick(s.id);
              return (
                <li key={s.id} className="agent-customize__item agent-customize__item--static">
                  <img className="agent-customize__icon" src={s.icon} alt="" />
                  <span className="agent-customize__label">{s.label}</span>
                  {inQuick ? (
                    <span className="agent-customize__badge">In Quick Access</span>
                  ) : (
                    <button
                      type="button"
                      className="agent-customize__add"
                      onClick={() => nav.addToQuick(s.id)}
                    >
                      + Add
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </Modal>
  );
};

export const AgentLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const nav = useQuickAccess(user?.id);

  useEffect(() => {
    setSidebarOpen(false);
    setMoreOpen(false);
  }, [location.pathname]);

  const onLogout = () => {
    logout();
    navigate("/");
  };

  const activeSection = AGENT_SECTIONS.find((s) =>
    s.end ? location.pathname === s.to : location.pathname.startsWith(s.to),
  );

  const navLink = (item: (typeof AGENT_SECTIONS)[number], withRemove = false) => (
    <NavLink
      key={item.id}
      to={item.to}
      end={item.end}
      className={({ isActive }) =>
        `agent__nav-link ${isActive ? "agent__nav-link--active" : ""}`
      }
    >
      <img className="agent__nav-icon" src={item.icon} alt="" />
      <span className="agent__nav-label">{item.label}</span>
      {withRemove && (
        <button
          type="button"
          className="agent__nav-remove"
          aria-label={`Remove ${item.label} from Quick Access`}
          title="Remove from Quick Access"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            nav.removeFromQuick(item.id);
          }}
        >
          ×
        </button>
      )}
    </NavLink>
  );

  return (
    <div className="agent">
      <aside className={`agent__sidebar ${sidebarOpen ? "agent__sidebar--open" : ""}`}>
        <Link to="/agent" className="agent__logo">
          <img className="agent__logo-img" src="/logo.png" alt="" />
          <span>
            Liberasen
            <small>Travel Agent Panel</small>
          </span>
        </Link>

        <nav className="agent__nav">
          <div className="agent__nav-head">
            <span className="agent__nav-title">Quick Access</span>
            <button
              type="button"
              className="agent__nav-customize"
              onClick={() => setCustomizeOpen(true)}
            >
              Customize
            </button>
          </div>
          {nav.quickSections.map((s) => navLink(s, true))}

          {nav.moreSections.length > 0 && (
            <div className="agent__more">
              <button
                type="button"
                className={`agent__nav-link agent__nav-link--toggle ${
                  nav.moreSections.some((s) =>
                    s.end ? location.pathname === s.to : location.pathname.startsWith(s.to),
                  )
                    ? "agent__nav-link--active"
                    : ""
                }`}
                onClick={() => setMoreOpen((v) => !v)}
                aria-expanded={moreOpen}
              >
                <span className="agent__nav-label">More</span>
                <span className="agent__nav-caret">{moreOpen ? "▴" : "▾"}</span>
              </button>
              {moreOpen && (
                <div className="agent__more-list">
                  {nav.moreSections.map((s) => navLink(s))}
                </div>
              )}
            </div>
          )}
        </nav>

        <div className="agent__sidebar-footer">
          {user && (
            <Link to="/agent/settings" className="agent__sidebar-profile">
              <Avatar userId={user.id} size={40} cacheKey={user.updatedAt ?? undefined} />
              <span className="agent__sidebar-profile-info">
                <strong>
                  {user.firstName} {user.lastName}
                </strong>
                <span>{user.email}</span>
              </span>
            </Link>
          )}
          <button type="button" className="agent__nav-link" onClick={onLogout}>
            <img className="agent__nav-icon" src={iconLogout} alt="" />
            <span className="agent__nav-label">Log out</span>
          </button>
          <Link to="/" className="agent__nav-link">
            <img className="agent__nav-icon" src={iconBack} alt="" />
            <span className="agent__nav-label">Back to site</span>
          </Link>
        </div>
      </aside>

      {sidebarOpen && (
        <div className="agent__overlay" onClick={() => setSidebarOpen(false)} />
      )}

      <div className="agent__main">
        <header className="agent__topbar">
          <button
            type="button"
            className="agent__burger"
            aria-label="Toggle menu"
            onClick={() => setSidebarOpen((v) => !v)}
          >
            <img className="agent__burger-icon" src={hamburgerIcon} alt="" />
          </button>
          <div className="agent__topbar-title">
            {activeSection?.label ?? "Travel Agent Panel"}
          </div>
          <div className="agent__topbar-actions">
            {user && <NotificationBell userId={user.id} />}
          </div>
        </header>
        <main className="agent__content">
          <Outlet />
        </main>
      </div>

      <CustomizeNavModal
        open={customizeOpen}
        onClose={() => setCustomizeOpen(false)}
        nav={nav}
      />
    </div>
  );
};
