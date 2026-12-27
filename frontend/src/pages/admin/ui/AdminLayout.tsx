import { useCallback, useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../../features/auth/model/AuthContext";
import { userApiClient } from "../../../entities/user/api/userApi";
import { hotelApi } from "../../../entities/hotel/api/hotelApi";
import type { AdminUser } from "../../../entities/user/model/types";
import type { Hotel } from "../../../entities/hotel/model/types";
import { Spinner } from "../../../shared/ui/Spinner";
import { Avatar } from "../../../shared/ui/Avatar";
import iconDashboard from "../../../shared/images/dashboard.png";
import iconUsers from "../../../shared/images/users.png";
import iconHotels from "../../../shared/images/hotels.png";
import iconOrders from "../../../shared/images/orders.png";
import iconAgents from "../../../shared/images/agents.png";
import iconNotifications from "../../../shared/images/notifications.png";
import iconAnalytics from "../../../shared/images/analytics.png";
import iconAudit from "../../../shared/images/audit.png";
import iconBack from "../../../shared/images/back.png";
import iconSearch from "../../../shared/images/search.png";
import iconLogout from "../../../shared/images/logout.png";
import hamburgerIcon from "../../../shared/icons/hamburger_menu.png";
import "./AdminLayout.scss";

const navItems = [
  { to: "/admin", label: "Dashboard", end: true, icon: iconDashboard },
  { to: "/admin/users", label: "Users", icon: iconUsers },
  { to: "/admin/hotels", label: "Hotels", icon: iconHotels },
  { to: "/admin/orders", label: "Orders & Payments", icon: iconOrders },
  { to: "/admin/travel-agents", label: "Travel Agents", icon: iconAgents },
  { to: "/admin/notifications", label: "Notifications", icon: iconNotifications },
  { to: "/admin/analytics", label: "Analytics", icon: iconAnalytics },
  { to: "/admin/security-logs", label: "Security Logs", icon: iconAudit },
];

interface SearchResults {
  users: AdminUser[];
  hotels: Hotel[];
}

const GlobalSearch = () => {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResults | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    const timer = setTimeout(async () => {
      const [users, hotels] = await Promise.all([
        userApiClient.getAllUsers().catch(() => [] as AdminUser[]),
        hotelApi.searchHotels({ q, size: 5 }).catch(() => ({ content: [] })),
      ]);
      const lower = q.toLowerCase();
      setResults({
        users: users
          .filter(
            (u) =>
              u.email.toLowerCase().includes(lower) ||
              `${u.firstName} ${u.lastName}`.toLowerCase().includes(lower),
          )
          .slice(0, 5),
        hotels: (hotels.content ?? [])
          .map((h) => ({ id: Number(h.id), name: h.fields?.name ?? h.id }) as unknown as Hotel)
          .filter((h) => h.name?.toLowerCase().includes(lower))
          .slice(0, 5),
      });
      setLoading(false);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const go = useCallback(
    (to: string) => {
      setOpen(false);
      setQuery("");
      setResults(null);
      navigate(to);
    },
    [navigate],
  );

  const hasResults = results && (results.users.length > 0 || results.hotels.length > 0);

  return (
    <div className="admin-search" ref={boxRef}>
      <img className="admin-search__icon" src={iconSearch} alt="" />
      <input
        className="admin-search__input"
        type="search"
        placeholder="Search users, hotels…"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
      />
      {open && query.trim().length >= 2 && (
        <div className="admin-search__dropdown">
          {loading && <div className="admin-search__loading"><Spinner label="Searching…" /></div>}
          {!loading && !hasResults && (
            <div className="admin-search__empty">No results for “{query.trim()}”</div>
          )}
          {!loading && hasResults && (
            <>
              {results.users.length > 0 && (
                <div className="admin-search__group">
                  <div className="admin-search__group-title">Users</div>
                  {results.users.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      className="admin-search__item"
                      onClick={() => go(`/admin/users?q=${encodeURIComponent(u.email)}`)}
                    >
                      <strong>{u.firstName} {u.lastName}</strong>
                      <span>{u.email} · {u.role}</span>
                    </button>
                  ))}
                </div>
              )}
              {results.hotels.length > 0 && (
                <div className="admin-search__group">
                  <div className="admin-search__group-title">Hotels</div>
                  {results.hotels.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      className="admin-search__item"
                      onClick={() => go(`/admin/hotels?q=${encodeURIComponent(h.name ?? "")}`)}
                    >
                      <strong>{h.name}</strong>
                      <span>{[h.city, h.country].filter(Boolean).join(", ")}</span>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};

export const AdminLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  const onLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div className="admin">
      <aside className={`admin__sidebar ${sidebarOpen ? "admin__sidebar--open" : ""}`}>
        <Link to="/admin" className="admin__logo">
          <img className="admin__logo-img" src="/logo.png" alt="" />
          <span>
            Liberasen
            <small>Admin Panel</small>
          </span>
        </Link>
        <nav className="admin__nav">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `admin__nav-link ${isActive ? "admin__nav-link--active" : ""}`
              }
            >
              <img className="admin__nav-icon" src={item.icon} alt="" />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="admin__sidebar-footer">
          {user && (
            <Link to="/profile" className="admin__sidebar-profile">
              <Avatar userId={user.id} size={40} cacheKey={user.updatedAt ?? undefined} />
              <span className="admin__sidebar-profile-info">
                <strong>
                  {user.firstName} {user.lastName}
                </strong>
                <span>{user.email}</span>
              </span>
            </Link>
          )}
          <button
            type="button"
            className="admin__nav-link admin__nav-link--button"
            onClick={onLogout}
          >
            <img className="admin__nav-icon" src={iconLogout} alt="" />
            Log out
          </button>
          <Link to="/" className="admin__nav-link">
            <img className="admin__nav-icon" src={iconBack} alt="" />
            Back to site
          </Link>
        </div>
      </aside>

      {sidebarOpen && (
        <div className="admin__overlay" onClick={() => setSidebarOpen(false)} />
      )}

      <div className="admin__main">
        <header className="admin__topbar">
          <button
            type="button"
            className="admin__burger"
            aria-label="Toggle menu"
            onClick={() => setSidebarOpen((v) => !v)}
          >
            <img className="admin__burger-icon" src={hamburgerIcon} alt="" />
          </button>
          <GlobalSearch />
        </header>
        <main className="admin__content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
