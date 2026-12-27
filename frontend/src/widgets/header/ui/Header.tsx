import { useEffect, useState } from "react";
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

  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    if (!menuOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeMenu();
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const onLogout = () => {
    logout();
    closeMenu();
    navigate("/");
  };

  return (
    <>
      <header className="header">
        <Link to="/" className="header__logo">
          <img className="header__logo-img" src="/logo.png" alt="" />
          <span>Liberasen</span>
        </Link>

        <nav className="header__navigation">
          {navigation.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                `header__link ${isActive ? "header__link--active" : ""}`
              }
              onClick={closeMenu}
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
                onClick={closeMenu}
              >
                <Avatar userId={user.id} size={40} cacheKey={user.updatedAt ?? undefined} />
              </Link>
              {user.role !== "ADMIN" && user.role !== "MANAGER" && (
                <Link to="/bookings" className="header__user-link" onClick={closeMenu}>
                  My Bookings
                </Link>
              )}
              {user.role === "ADMIN" && (
                <Link to="/admin" className="header__user-link" onClick={closeMenu}>
                  Admin Panel
                </Link>
              )}
              {user.role === "MANAGER" && (
                <Link to="/manager" className="header__user-link" onClick={closeMenu}>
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
              <Link to="/login" className="header__login" onClick={closeMenu}>
                Sign In
              </Link>
              <Link to="/register" className="header__signup" onClick={closeMenu}>
                Sign Up
              </Link>
            </div>
          )}
          <button
            type="button"
            className={`header__burger ${menuOpen ? "header__burger--open" : ""}`}
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            <img className="header__burger-icon" src={hamburgerIcon} alt="" />
          </button>
        </div>
      </header>

      <div
        className={`header__overlay ${menuOpen ? "header__overlay--open" : ""}`}
        onClick={closeMenu}
        aria-hidden="true"
      />

      <aside
        className={`header__drawer ${menuOpen ? "header__drawer--open" : ""}`}
        aria-hidden={!menuOpen}
      >
        <div className="header__drawer-head">
          <span className="header__drawer-title">Menu</span>
          <button
            type="button"
            className="header__drawer-close"
            aria-label="Close menu"
            onClick={closeMenu}
          >
            ×
          </button>
        </div>

        <nav className="header__drawer-nav">
          {navigation.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                `header__drawer-link ${isActive ? "header__drawer-link--active" : ""}`
              }
              onClick={closeMenu}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {isAuthenticated && user ? (
          <div className="header__drawer-user">
            <Link to="/profile" className="header__drawer-profile" onClick={closeMenu}>
              <Avatar userId={user.id} size={36} cacheKey={user.updatedAt ?? undefined} />
              <span className="header__drawer-name">
                {user.firstName} {user.lastName}
              </span>
            </Link>
            <div className="header__drawer-links">
              {user.role !== "ADMIN" && user.role !== "MANAGER" && (
                <Link to="/bookings" className="header__drawer-action" onClick={closeMenu}>
                  My Bookings
                </Link>
              )}
              {user.role === "ADMIN" && (
                <Link to="/admin" className="header__drawer-action" onClick={closeMenu}>
                  Admin Panel
                </Link>
              )}
              {user.role === "MANAGER" && (
                <Link to="/manager" className="header__drawer-action" onClick={closeMenu}>
                  Manager Panel
                </Link>
              )}
            </div>
            <button type="button" className="header__drawer-logout" onClick={onLogout}>
              <img src={logoutIcon} alt="" width={20} height={20} />
              Log out
            </button>
          </div>
        ) : (
          <div className="header__drawer-auth">
            <Link to="/login" className="header__drawer-login" onClick={closeMenu}>
              Sign In
            </Link>
            <Link to="/register" className="header__drawer-signup" onClick={closeMenu}>
              Sign Up
            </Link>
          </div>
        )}
      </aside>
    </>
  );
};
