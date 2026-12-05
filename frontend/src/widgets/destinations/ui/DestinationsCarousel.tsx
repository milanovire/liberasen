import { useEffect, useState } from "react";
import { hotelApi } from "../../../entities/hotel/api/hotelApi";
import type { Country } from "../../../entities/hotel/model/types";
import { CountryCard } from "../../../entities/hotel/ui/CountryCard";
import { SectionHeading } from "../../../shared/ui/SectionHeading";
import { Spinner } from "../../../shared/ui/Spinner";
import { EmptyState } from "../../../shared/ui/EmptyState";
import "./DestinationsCarousel.scss";

const Track = ({ countries }: { countries: Country[] }) => (
  <div className="destinations-carousel__track">
    {[...countries, ...countries].map((country, i) => (
      <div key={`${country.country}-${i}`} className="destinations-carousel__item">
        <CountryCard country={country} />
      </div>
    ))}
  </div>
);

export const DestinationsCarousel = () => {
  const [countries, setCountries] = useState<Country[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    hotelApi
      .getCountries()
      .then(setCountries)
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : "Failed to load destinations"),
      );
  }, []);

  if (error) {
    return (
      <section className="destinations-carousel section" id="destinations">
        <SectionHeading eyebrow="Explore the world" title="Top Destinations" />
        <EmptyState title="Destinations unavailable" description={error} />
      </section>
    );
  }

  if (!countries) {
    return (
      <section className="destinations-carousel section" id="destinations">
        <SectionHeading eyebrow="Explore the world" title="Top Destinations" />
        <Spinner />
      </section>
    );
  }

  if (countries.length === 0) {
    return (
      <section className="destinations-carousel section" id="destinations">
        <SectionHeading eyebrow="Explore the world" title="Top Destinations" />
        <EmptyState
          title="No destinations yet"
          description="Destinations will appear here once hotels are added."
        />
      </section>
    );
  }

  return (
    <section className="destinations-carousel section" id="destinations">
      <SectionHeading
        eyebrow="Explore the world"
        title="Top Destinations"
        description="Discover extraordinary places and find your next unforgettable destination."
        linkTo="/destinations"
        linkLabel="View All"
      />
      <div className="destinations-carousel__viewport">
        <Track countries={countries} />
      </div>
    </section>
  );
};

