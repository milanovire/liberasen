import "./WhyChoose.scss";

const features = [
  {
    icon: "+",
    title: "Best Price Guarantee",
    text: "We compare thousands of hotels worldwide so you always get the best deal for your trip.",
  },
  {
    icon: "+",
    title: "Secure Booking",
    text: "Your payments and personal data are protected with industry-standard security.",
  },
  {
    icon: "+",
    title: "Verified Reviews",
    text: "Ratings and reviews come from real travelers who stayed at the property.",
  },
  {
    icon: "+",
    title: "24/7 Support",
    text: "Our travel experts are available around the clock to help with any question.",
  },
  {
    icon: "+",
    title: "Global Coverage",
    text: "From boutique stays to luxury resorts — destinations across every continent.",
  },
  {
    icon: "+",
    title: "Instant Confirmation",
    text: "Book in minutes and receive your confirmation immediately after payment.",
  },
];

export const WhyChoose = () => (
  <section className="why-choose section" id="about">
    <div className="why-choose__inner">
      <div className="why-choose__heading">
        <span className="why-choose__eyebrow">Why Liberasen</span>
        <h2 className="why-choose__title">Why Choose Liberasen</h2>
        <p className="why-choose__description">
          Everything you need to plan, book and enjoy your next journey — in one place.
        </p>
      </div>
      <div className="why-choose__grid">
        {features.map((f) => (
          <article key={f.title} className="why-choose__card">
            <span className="why-choose__icon" aria-hidden="true">
              {f.icon}
            </span>
            <h3>{f.title}</h3>
            <p>{f.text}</p>
          </article>
        ))}
      </div>
    </div>
  </section>
);
