import { Link } from "react-router-dom";
import "./Hero.scss";
  
export const Hero = () => {
  return (
    <section className="hero" id="home">
      <div className="hero__content">
        <span className="hero__label">YOUR JOURNEY STARTS HERE</span>

        <h1 className="hero__title">
          Discover the World <br /> with <span className="hero__brand">Liberasen</span>
        </h1>

        <p className="hero__description">
          Book hotels, explore destinations and turn your travel dreams into reality.
          From tropical beaches to cosmopolitan cities — your next adventure is one
          click away.
        </p>

        <Link to="/destinations" className="hero__button">
          Start Exploring
          <span aria-hidden="true">→</span>
        </Link>

      </div>
    </section>
  );
};
