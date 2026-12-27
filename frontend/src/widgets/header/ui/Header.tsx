import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../../features/auth/model/AuthContext";
import { Avatar } from "../../../shared/ui/Avatar";
import { NotificationBell } from "./NotificationBell";
import logoutIcon from "../../../shared/images/logout.png";
import hamburgerIcon from "../../../shared/icons/hamburger_menu.png";
import "./Header.scss";

const navigation = [
  { label: "Home", to: "/" },
  { label: "Destinations", to: "/destinations" },
  { label: "Hotels", to: "/hotels" },
  { label: "About Us", to: "/about" },
];

export const Header = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const onLogout = () => {
    logout();
    setMenuOpen(false);
    navigate("/");
  };

  return (
    <header className="header">
      <Link to="/" className="header__logo">
        <img className="header__logo-img" src="/logo.png" alt="" />
        <span>Liberasen</span>
      </Link>

      <nav className={`header__navigation ${menuOpen ? "header__navigation--open" : ""}`}>
        {navigation.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            className={({ isActive }) =>
              `header__link ${isActive ? "header__link--active" : ""}`
            }
            onClick={() => setMenuOpen(false)}
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="header__actions">
        <NotificationBell />
        {isAuthenticated && user ? (
          <div className="header__user">
            <Link
              to="/profile"
              className="header__avatar"
              title={user.firstName}
              onClick={() => setMenuOpen(false)}
            >
              <Avatar userId={user.id} size={40} cacheKey={user.updatedAt ?? undefined} />
            </Link>
            {user.role !== "ADMIN" && user.role !== "MANAGER" && (
              <Link to="/bookings" className="header__user-link" onClick={() => setMenuOpen(false)}>
                My Bookings
              </Link>
            )}
            {user.role === "ADMIN" && (
              <Link to="/admin" className="header__user-link" onClick={() => setMenuOpen(false)}>
                Admin Panel
              </Link>
            )}
            {user.role === "MANAGER" && (
              <Link to="/manager" className="header__user-link" onClick={() => setMenuOpen(false)}>
                Manager Panel
              </Link>
            )}
            <button
              type="button"
              className="header__logout"
              aria-label="Log out"
              title="Log out"
              onClick={onLogout}
            >
              <img src={logoutIcon} alt="" width={20} height={20} />
            </button>
          </div>
        ) : (
          <div className="header__auth">
            <Link to="/login" className="header__login" onClick={() => setMenuOpen(false)}>
              Sign In
            </Link>
            <Link to="/register" className="header__signup" onClick={() => setMenuOpen(false)}>
              Sign Up
            </Link>
          </div>
        )}
        <button
          type="button"
          className={`header__burger ${menuOpen ? "header__burger--open" : ""}`}
          aria-label="Toggle menu"
          onClick={() => setMenuOpen((v) => !v)}
        >
          <img className="header__burger-icon" src={hamburgerIcon} alt="" />
        </button>
      </div>
    </header>
  );
};
