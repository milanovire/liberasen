import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import "./Hero.scss";

const RING_ICONS = [
  {
    to: "/destinations",
    label: "Destinations",
    angle: -143.5,
    path: "M12 21s-7-5.5-7-11a7 7 0 0 1 14 0c0 5.5-7 11-7 11zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
    color: "#2563eb",
  },
  {
    to: "/hotels",
    label: "Hotels",
    angle: -112.5,
    path: "M4 21V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v16M2 21h20M8 7h2m4 0h2M8 11h2m4 0h2M8 15h2m4 0h2M10 21v-3h4v3",
    color: "#0ea5e9",
  },
  {
    to: "/about",
    label: "About Us",
    angle: -67.5,
    path: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zm0-14v.01M12 11v6",
    color: "#475569",
  },
  {
    to: "/destinations",
    label: "Flights",
    angle: -22.5,
    path: "M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z",
    color: "#3b82f6",
  },
  {
    to: "/bookings",
    label: "My Bookings",
    angle: 22.5,
    path: "M7 2v3m10-3v3M4 9h16M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zm3 6h.01M11 11h.01M15 11h.01M7 15h.01M11 15h.01M15 15h.01M19 15h.01",
    color: "#6366f1",
  },
  {
    to: "/hotels",
    label: "Top Hotels",
    angle: 67.5,
    path: "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z",
    color: "#0ea5e9",
  },
  {
    to: "/about",
    label: "Support",
    angle: 112.5,
    path: "M21 11.5a8.38 8.38 0 0 1-8.5 8.5 8.5 8.5 0 0 1-3.8-.9L3 21l1.9-5.7a8.5 8.5 0 1 1 16.1-3.8z",
    color: "#64748b",
  },
  {
    to: "/register",
    label: "Get Started",
    angle: 150.6,
    path: "M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2m13-14a4 4 0 1 1-8 0 4 4 0 0 1 8 0zm5 10v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75",
    color: "#2563eb",
  },
];

const RING_RX = 44; 
const RING_RY = 42; 

const ringPosition = (angle: number) => {
  const rad = (angle * Math.PI) / 180;
  return {
    left: `${50 + RING_RX * Math.cos(rad)}%`,
    top: `${50 + RING_RY * Math.sin(rad)}%`,
  };
};

const RouteArcs = () => (
  <svg
    className="hero__routes"
    viewBox="0 0 1440 800"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
  >
    <g fill="none" strokeLinecap="round">
      <path
        className="hero__route hero__route--1"
        d="M-40 620 C 240 420, 420 700, 720 480 S 1180 240, 1500 380"
      />
      <path
        className="hero__route hero__route--2"
        d="M-60 180 C 260 320, 520 80, 820 220 S 1240 420, 1520 300"
      />
      <path
        className="hero__route hero__route--3"
        d="M200 -40 C 420 160, 700 60, 900 200 S 1300 380, 1480 260"
      />
    </g>
    <g fill="#93b4e8">
      <circle cx="240" cy="560" r="4" />
      <circle cx="720" cy="480" r="5" />
      <circle cx="1180" cy="290" r="4" />
      <circle cx="520" cy="140" r="4" />
      <circle cx="980" cy="330" r="4" />
    </g>
    <g fill="#ffffff" stroke="#93b4e8" strokeWidth="1.5">
      <circle cx="240" cy="560" r="7" />
      <circle cx="720" cy="480" r="8" />
      <circle cx="1180" cy="290" r="7" />
    </g>
  </svg>
);

const Orb = ({ className }: { className: string }) => (
  <div className={`hero__orb ${className}`} aria-hidden="true" />
);

const Particles = () => (
  <div className="hero__particles" aria-hidden="true">
    {[
      { x: "8%", y: "22%", s: 5, d: "0s" },
      { x: "15%", y: "68%", s: 4, d: "0.8s" },
      { x: "24%", y: "40%", s: 3, d: "1.6s" },
      { x: "33%", y: "80%", s: 5, d: "0.4s" },
      { x: "45%", y: "14%", s: 4, d: "2s" },
      { x: "58%", y: "76%", s: 3, d: "1.1s" },
      { x: "68%", y: "30%", s: 5, d: "0.2s" },
      { x: "78%", y: "62%", s: 4, d: "1.9s" },
      { x: "88%", y: "26%", s: 3, d: "1.4s" },
      { x: "93%", y: "72%", s: 5, d: "0.6s" },
      { x: "12%", y: "50%", s: 3, d: "2.4s" },
      { x: "52%", y: "55%", s: 4, d: "2.8s" },
    ].map((p, i) => (
      <span
        key={i}
        className="hero__particle"
        style={
          {
            left: p.x,
            top: p.y,
            width: p.s,
            height: p.s,
            animationDelay: p.d,
          } as CSSProperties
        }
      />
    ))}
  </div>
);

export const Hero = () => {
  return (
    <section className="hero" id="home">
      <RouteArcs />
      <Orb className="hero__orb--blue" />
      <Orb className="hero__orb--lavender" />
      <Particles />
      <div className="hero__orbit" aria-hidden="true" />
      <div className="hero__content">
        <span className="hero__label">YOUR JOURNEY STARTS HERE</span>

        <h1 className="hero__title">
          Discover the World
          <br />
          with <span className="hero__brand">Liberasen</span>
        </h1>

        <p className="hero__description">
          Book hotels, explore destinations and turn your travel dreams into reality.
        </p>

        <div className="hero__actions">
          <Link to="/destinations" className="hero__button">
            Start Exploring
            <span aria-hidden="true">→</span>
          </Link>
          <Link to="/hotels" className="hero__link">
            Browse Hotels
          </Link>
        </div>
      </div>

      <div className="hero__ring">
        {RING_ICONS.map((icon, i) => (
          <Link
            key={icon.label}
            to={icon.to}
            className="hero__icon"
            style={
              {
                ...ringPosition(icon.angle),
                "--icon-color": icon.color,
                animationDelay: `${i * 0.55}s`,
              } as CSSProperties
            }
            aria-label={icon.label}
          >
            <span className="hero__icon-tile">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d={icon.path} />
              </svg>
            </span>
            <span className="hero__icon-label">{icon.label}</span>
          </Link>
        ))}
      </div>
    </section>
  );
};
