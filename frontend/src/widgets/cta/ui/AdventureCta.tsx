import { Link } from "react-router-dom";
import "./AdventureCta.scss";

export const AdventureCta = () => (
  <section className="adventure-cta">
    <div className="adventure-cta__inner">
      <span className="adventure-cta__eyebrow">Your next adventure</span>
      <h2 className="adventure-cta__title">Ready to explore the world?</h2>
      <p className="adventure-cta__text">
        Join thousands of travelers who book smarter with Liberasen. Your dream
        destination is closer than you think.
      </p>
      <div className="adventure-cta__actions">
        <Link to="/destinations" className="adventure-cta__button">
          Start Exploring
        </Link>
        <Link to="/register" className="adventure-cta__secondary">
          Create Free Account
        </Link>
      </div>
    </div>
  </section>
);
