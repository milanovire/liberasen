import { Link } from "react-router-dom";
import "./AdventureCta.scss";

export const AdventureCta = () => (
  <section className="adventure-cta">
    <div className="adventure-cta__inner">
      <svg className="adventure-cta__route" viewBox="0 0 1200 400" preserveAspectRatio="none" aria-hidden="true">
        <path
          className="adventure-cta__route-path"
          d="M-40 320 C 220 180, 420 380, 640 240 S 1040 120, 1260 220"
          fill="none"
        />
        <path
          className="adventure-cta__route-path adventure-cta__route-path--2"
          d="M-40 120 C 260 260, 480 80, 720 200 S 1060 320, 1260 160"
          fill="none"
        />
      </svg>

      <div className="adventure-cta__orb adventure-cta__orb--blue" aria-hidden="true" />
      <div className="adventure-cta__orb adventure-cta__orb--lavender" aria-hidden="true" />
      <div className="adventure-cta__orb adventure-cta__orb--lime" aria-hidden="true" />

      <div className="adventure-cta__content">
        <h2 className="adventure-cta__title">
          Ready to <span className="adventure-cta__accent">explore</span> the world?
        </h2>
        <p className="adventure-cta__text">
          Join thousands of travelers who book smarter with Liberasen. Your dream destination is closer than you think.
        </p>
        <div className="adventure-cta__actions">
          <Link to="/destinations" className="adventure-cta__button">
            Start Exploring
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14" />
              <path d="m13 6 6 6-6 6" />
            </svg>
          </Link>
          <Link to="/hotels" className="adventure-cta__link">
            Browse Hotels
          </Link>
        </div>
      </div>

      <figure className="adventure-cta__photo" aria-hidden="true">
        <img
          src="https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=800&q=80"
          alt=""
          loading="lazy"
        />
      </figure>
    </div>
  </section>
);
