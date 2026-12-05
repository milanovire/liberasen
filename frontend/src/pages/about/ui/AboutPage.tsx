import { Header } from "../../../widgets/header/ui/Header";
import { Footer } from "../../../widgets/footer/ui/Footer";
import { AdventureCta } from "../../../widgets/cta/ui/AdventureCta";
import "./AboutPage.scss";

const values = [
  {
    title: "Our Mission",
    text: "Liberasen exists to make world travel simple, affordable and joyful. We connect travelers with the best hotels on the planet through a fast, transparent booking experience.",
  },
  {
    title: "What We Do",
    text: "From boutique city stays to tropical resorts, Liberasen aggregates verified hotels across dozens of countries, shows honest ratings from real guests, and handles booking and payment securely in one place.",
  },
  {
    title: "How It Works",
    text: "Search your destination, compare rooms and prices, book instantly and pay securely. Your confirmation and booking details are always available in your account.",
  },
];

export const AboutPage = () => (
  <>
    <Header />
    <main className="page about-page">
      <section className="about-page__hero">
        <span className="about-page__eyebrow">About Us</span>
        <h1>Discover the World with Liberasen</h1>
        <p>
          Liberasen is a travel booking platform built for explorers. We believe
          planning a trip should feel as exciting as taking it — simple search,
          transparent prices and stays you can trust.
        </p>
      </section>

      <section className="about-page__values">
        {values.map((v) => (
          <article key={v.title} className="about-page__card">
            <h2>{v.title}</h2>
            <p>{v.text}</p>
          </article>
        ))}
      </section>

      <AdventureCta />
    </main>
    <Footer />
  </>
);
