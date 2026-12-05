import { Header } from "../../../widgets/header/ui/Header";
import { Hero } from "../../../widgets/hero/ui/Hero";
import { Motivation } from "../../../widgets/motivation/ui/Motivation";
import { DestinationsCarousel } from "../../../widgets/destinations/ui/DestinationsCarousel";
import { HotelsSection } from "../../../widgets/hotels/ui/HotelsSection";
import { WhyChoose } from "../../../widgets/why-choose/ui/WhyChoose";
import { AdventureCta } from "../../../widgets/cta/ui/AdventureCta";
import { Footer } from "../../../widgets/footer/ui/Footer";
import "./HomePage.scss";

export const HomePage = () => {
  return (
    <>
      <Header />
      <main className="home-page">
        <Hero />
        <Motivation
          text="New places. New stories. New you."
          highlight="New you."
        /> 
        <DestinationsCarousel />
        <Motivation
          text="Find your perfect stay, wherever your journey leads."
          highlight="perfect stay"
        />
        <HotelsSection />
        <WhyChoose />
        <AdventureCta />
      </main>
      <Footer />
    </>
  );
};
