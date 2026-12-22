import { Link } from "react-router-dom";
import "./Footer.scss";

const columns = [
  {
    title: "Explore",
    links: [
      { label: "Home", to: "/" },
      { label: "Destinations", to: "/destinations" },
      { label: "Hotels", to: "/hotels" },
      { label: "About Us", to: "/about" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Sign In", to: "/login" },
      { label: "Sign Up", to: "/register" },
      { label: "My Profile", to: "/profile" },
      { label: "My Bookings", to: "/bookings" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About Us", to: "/about" },
      { label: "Contact", to: "/about" },
      { label: "Privacy Policy", to: "/about" },
      { label: "Terms of Service", to: "/about" },
    ],
  },
];

export const Footer = () => (
  <footer className="footer">
    <div className="footer__inner">
      <div className="footer__brand">
        <Link to="/" className="footer__logo">
          <img className="footer__logo-img" src="/logo.png" alt="" />
          <span>Liberasen</span>
        </Link>
        <p className="footer__tagline">
          Discover the world with Liberasen. Book hotels, explore destinations and turn your travel dreams into reality.
        </p>
      </div>

      {columns.map((col) => (
        <nav key={col.title} className="footer__col" aria-label={col.title}>
          <h4 className="footer__col-title">{col.title}</h4>
          <ul>
            {col.links.map((link) => (
              <li key={link.label}>
                <Link to={link.to} className="footer__link">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ))}
    </div>

    <div className="footer__bottom">
      <p>© {new Date().getFullYear()} Liberasen. All rights reserved.</p>
    </div>
  </footer>
);
