import "./WhyChoose.scss";

const features = [
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z" />
        <circle cx="7.5" cy="7.5" r="1.2" fill="currentColor" stroke="none" />
      </svg>
    ),
    title: "Best Price Guarantee",
    text: "We compare thousands of hotels worldwide so you always get the best deal for your trip.",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-3.6 8-10V5.2L12 2 4 5.2V12c0 6.4 8 10 8 10z" />
        <path d="m9 11.5 2 2 4-4.5" />
      </svg>
    ),
    title: "Secure Booking",
    text: "Your payments and personal data are protected with industry-standard security.",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2.5l2.9 6.2 6.6.7-4.9 4.5 1.3 6.6L12 17.4l-5.9 3.1 1.3-6.6L2.5 9.4l6.6-.7z" />
      </svg>
    ),
    title: "Verified Reviews",
    text: "Ratings and reviews come from real travelers who stayed at the property.",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 13a8 8 0 0 1 16 0" />
        <rect x="2.5" y="13" width="4" height="6" rx="2" />
        <rect x="17.5" y="13" width="4" height="6" rx="2" />
        <path d="M20 19a4 4 0 0 1-4 3h-3" />
      </svg>
    ),
    title: "24/7 Support",
    text: "Our travel experts are available around the clock to help with any question.",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18" />
        <path d="M12 3a15 15 0 0 1 0 18 15 15 0 0 1 0-18z" />
      </svg>
    ),
    title: "Global Coverage",
    text: "From boutique stays to luxury resorts — destinations across every continent.",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12z" />
      </svg>
    ),
    title: "Instant Confirmation",
    text: "Book in minutes and receive your confirmation immediately after payment.",
  },
];

export const WhyChoose = () => (
  <section className="why-choose section" id="about">
    <div className="why-choose__inner">
      <div className="why-choose__intro">
        <h2 className="why-choose__title">
          Why Choose <span className="why-choose__brand">Liberasen</span>
        </h2>
        <p className="why-choose__description">
          Everything you need to plan, book and enjoy your next journey — in one place.
        </p>
        <div className="why-choose__collage" aria-hidden="true">
          <figure className="why-choose__photo why-choose__photo--a">
            <img
              src="https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=80"
              alt=""
              loading="lazy"
            />
          </figure>
          <figure className="why-choose__photo why-choose__photo--b">
            <img
              src="https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=700&q=80"
              alt=""
              loading="lazy"
            />
          </figure>
          <figure className="why-choose__photo why-choose__photo--c">
            <img
              src="https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=500&q=80"
              alt=""
              loading="lazy"
            />
          </figure>
        </div>
      </div>

      <div className="why-choose__features">
        <figure className="why-choose__float why-choose__float--a" aria-hidden="true">
          <img
            src="https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=500&q=80"
            alt=""
            loading="lazy"
          />
        </figure>
        <figure className="why-choose__float why-choose__float--b" aria-hidden="true">
          <img
            src="https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=500&q=80"
            alt=""
            loading="lazy"
          />
        </figure>

        {features.map((f, i) => (
          <article key={f.title} className="why-choose__feature">
            <span className="why-choose__index" aria-hidden="true">
              {String(i + 1).padStart(2, "0")}
            </span>
            <span className="why-choose__icon" aria-hidden="true">
              {f.icon}
            </span>
            <div className="why-choose__body">
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </div>
          </article>
        ))}
      </div>
    </div>
  </section>
);
