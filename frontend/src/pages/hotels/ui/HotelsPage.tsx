import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Header } from "../../../widgets/header/ui/Header";
import { Footer } from "../../../widgets/footer/ui/Footer";
import { hotelApi } from "../../../entities/hotel/api/hotelApi";
import type { Hotel } from "../../../entities/hotel/model/types";
import { HotelCard } from "../../../entities/hotel/ui/HotelCard";
import { useHotelPrices } from "../../../entities/hotel/model/useHotelPrices";
import { SectionHeading } from "../../../shared/ui/SectionHeading";
import { Input, Select } from "../../../shared/ui/Input";
import { Spinner } from "../../../shared/ui/Spinner";
import { EmptyState } from "../../../shared/ui/EmptyState";
import "./HotelsPage.scss";

const STAR_OPTIONS = [
  { value: "", label: "Any stars" },
  { value: "3", label: "3+ stars" },
  { value: "4", label: "4+ stars" },
  { value: "5", label: "5 stars" },
];

export const HotelsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const countryFilter = searchParams.get("country") ?? "";

  const [hotels, setHotels] = useState<Hotel[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [starFilter, setStarFilter] = useState("");

  useEffect(() => {
    hotelApi
      .getHotels()
      .then(setHotels)
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : "Failed to load hotels"),
      );
  }, []);

  const filtered = useMemo(() => {
    if (!hotels) return [];
    const q = search.trim().toLowerCase();
    return hotels.filter((h) => {
      if (h.isActive === false) return false;
      if (countryFilter && h.country !== countryFilter) return false;
      if (starFilter && (h.starRating ?? 0) < Number(starFilter)) return false;
      if (
        q &&
        ![h.name, h.city, h.country, h.address].some((v) =>
          v?.toLowerCase().includes(q),
        )
      ) {
        return false;
      }
      return true;
    });
  }, [hotels, search, starFilter, countryFilter]);

  const prices = useHotelPrices(filtered);
  const countries = useMemo(
    () => [...new Set((hotels ?? []).map((h) => h.country).filter(Boolean))] as string[],
    [hotels],
  );

  const clearFilters = () => {
    setSearch("");
    setStarFilter("");
    setSearchParams({});
  };

  return (
    <>
      <Header />
      <main className="page hotels-page">
        <SectionHeading
          eyebrow="Find your perfect stay"
          title={countryFilter ? `Hotels in ${countryFilter}` : "All Hotels"}
          description="Browse verified hotels and book your next stay in a few clicks."
        />

        <div className="hotels-page__filters">
          <Input
            placeholder="Search by name, city or country…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Select
            aria-label="Filter by country"
            value={countryFilter}
            onChange={(e) =>
              setSearchParams(e.target.value ? { country: e.target.value } : {})
            }
            options={[
              { value: "", label: "All countries" },
              ...countries.map((c) => ({ value: c as string, label: c as string })),
            ]}
          />
          <Select
            aria-label="Filter by star rating"
            value={starFilter}
            onChange={(e) => setStarFilter(e.target.value)}
            options={STAR_OPTIONS}
          />
          {(search || starFilter || countryFilter) && (
            <button type="button" className="hotels-page__clear" onClick={clearFilters}>
              Clear
            </button>
          )}
        </div>

        {error && <EmptyState title="Hotels unavailable" description={error} />}
        {!error && hotels === null && <Spinner label="Loading hotels…" />}
        {!error && hotels !== null && filtered.length === 0 && (
          <EmptyState
            title="No hotels found"
            description="Try adjusting your search or filters."
            action={
              <button type="button" className="hotels-page__clear" onClick={clearFilters}>
                Clear filters
              </button>
            }
          />
        )}

        {filtered.length > 0 && (
          <div className="hotels-page__grid">
            {filtered.map((hotel) => (
              <HotelCard
                key={hotel.id}
                hotel={hotel}
                minPrice={prices[hotel.id]?.minPrice}
                currency={prices[hotel.id]?.currency}
              />
            ))}
          </div>
        )}

        {countries.length > 0 && !countryFilter && (
          <div className="hotels-page__countries">
            <h3 className="hotels-page__countries-title">Browse by destination</h3>
            <div className="hotels-page__countries-grid">
              {countries.map((c) => (
                <button
                  key={c}
                  type="button"
                  className="hotels-page__country-chip"
                  onClick={() => setSearchParams({ country: c as string })}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        )}
      </main>
      <Footer />
    </>
  );
};
