import { useEffect, useState } from "react";
import { Header } from "../../../widgets/header/ui/Header";
import { Footer } from "../../../widgets/footer/ui/Footer";
import { hotelApi } from "../../../entities/hotel/api/hotelApi";
import type { Country } from "../../../entities/hotel/model/types";
import { CountryCard } from "../../../entities/hotel/ui/CountryCard";
import { SectionHeading } from "../../../shared/ui/SectionHeading";
import { Spinner } from "../../../shared/ui/Spinner";
import { EmptyState } from "../../../shared/ui/EmptyState";
import "./DestinationsPage.scss";

export const DestinationsPage = () => {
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

  return (
    <>
      <Header />
      <main className="page destinations-page">
        <SectionHeading
          eyebrow="Explore the world"
          title="Destinations"
          description="Top destinations hand-picked from hotels across the globe. Select a country to browse stays."
        />

        {error && <EmptyState title="Destinations unavailable" description={error} />}
        {!error && countries === null && <Spinner label="Loading destinations…" />}
        {!error && countries !== null && countries.length === 0 && (
          <EmptyState title="No destinations yet" description="Check back soon." />
        )}

        {countries && countries.length > 0 && (
          <div className="destinations-page__grid">
            {countries.map((c) => (
              <CountryCard key={`${c.country}-${c.city ?? ""}`} country={c} />
            ))}
          </div>
        )}
      </main>
      <Footer />
    </>
  );
};
