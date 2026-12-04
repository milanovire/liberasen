import "./HomePage.scss";

import { Header } from "../../../widgets/header/ui/Header";
import { Hero } from "../../../widgets/hero/ui/Hero";

export const HomePage = () => {
  return (
    <>
      <Header />
      <main className="home-page">
        <Hero />
        <section className="motivation">
          <p>
            New places. New stories. <span>New you.</span>
          </p>
        </section>

        <section className="destinations-section" id="destinations">
          <div className="destinations-section__heading">
            <span>EXPLORE THE WORLD</span>
            <h2>Top Destinations</h2>
            <p>
              Discover extraordinary places and find your nextunforgettable destination.
            </p>
          </div>
        </section>

        <section id="hotels" className="hotels-section">
          <div className="hotels-section__heading">
            <span>FIND YOUR PERFECT STAY</span>
            <h2>Featured Hotels</h2>
          </div>
        </section>

        <section id="about" className="about-section">
          <h2>Your next adventure starts with Liberasen.</h2>
          <p>
            Explore more, discover new places and make every journey memorable.
          </p>
        </section>
      </main>
    </>
  );
};