import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../../features/auth/model/AuthContext";
import { Avatar } from "../../../shared/ui/Avatar";
import "../../admin/ui/AdminLayout.scss";
import iconDashboard from "../../../shared/images/dashboard.png";
import iconHotels from "../../../shared/images/hotels.png";
import iconRooms from "../../../shared/images/bookings.png";
import iconOrders from "../../../shared/images/orders.png";
import iconUsers from "../../../shared/images/users.png";
import iconAnalytics from "../../../shared/images/analytics.png";
import iconBack from "../../../shared/images/back.png";
import iconAvatar from "../../../shared/images/avatar.png";
import iconLogout from "../../../shared/images/logout.png";
import hamburgerIcon from "../../../shared/icons/hamburger_menu.png";

const navItems = [
  { to: "/manager", label: "Dashboard", end: true, icon: iconDashboard },
  { to: "/manager/hotels", label: "My Hotels", icon: iconHotels },
  { to: "/manager/rooms", label: "Room Management", icon: iconRooms },
  { to: "/manager/bookings", label: "Bookings", icon: iconOrders },
  { to: "/manager/guests", label: "Guests", icon: iconUsers },
  { to: "/manager/analytics", label: "Analytics", icon: iconAnalytics },
  { to: "/manager/settings", label: "Profile & Settings", icon: iconAvatar },
];

export const ManagerLayout = () => {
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
        <Link to="/manager" className="admin__logo">
          <img className="admin__logo-img" src="/logo.png" alt="" />
          <span>
            Liberasen
            <small>Manager Panel</small>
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
            <Link to="/manager/settings" className="admin__sidebar-profile">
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
          <div className="admin-search" style={{ flex: 1 }} />
        </header>
        <main className="admin__content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
