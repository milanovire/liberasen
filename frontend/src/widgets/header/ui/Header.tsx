import "./Header.scss";

const navigation = [
  { label: "Home", href: "#home" },
  { label: "Destinations", href: "#destinations" },
  { label: "Hotels", href: "#hotels" },
  { label: "About Us", href: "#about" },
];

export const Header = () => {
  return (
    <header className="header">
      <a href="#home" className="header__logo">
        <span className="header__logo-icon">L</span>
        <span>Liberasen</span>
      </a>

      <nav className="header__navigation">
        {navigation.map((item, index) => (
          <a
            key={item.label}
            href={item.href}
            data-text={item.label}
            className={`header__link ${index === 0 ? "active" : ""}`}
          >
            {item.label}
          </a>
        ))}
      </nav>

      <div className="header__actions">
        <a href="/login" className="header__login"> Sign In</a>

        <a href="/register" className="header__signup">Sign Up</a>
      </div>
    </header>
  );
};