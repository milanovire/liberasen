import { useEffect, useMemo, useState } from "react";
import { hotelApi } from "../../../../entities/hotel/api/hotelApi";
import type { Hotel } from "../../../../entities/hotel/model/types";
import { HotelCard } from "../../../../entities/hotel/ui/HotelCard";
import { useHotelPrices } from "../../../../entities/hotel/model/useHotelPrices";
import { Input, Select } from "../../../../shared/ui/Input";
import { Spinner } from "../../../../shared/ui/Spinner";
import { EmptyState } from "../../../../shared/ui/EmptyState";
import { AdminPageHeader } from "../../../admin/ui/components/AdminUI";

const STAR_OPTIONS = [
  { value: "", label: "Any stars" },
  { value: "3", label: "3+ stars" },
  { value: "4", label: "4+ stars" },
  { value: "5", label: "5 stars" },
];

export const AgentExploreHotelsPage = () => {
  const [hotels, setHotels] = useState<Hotel[] | null>(null);
  const [countries, setCountries] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [countryFilter, setCountryFilter] = useState("");
  const [starFilter, setStarFilter] = useState("");

  useEffect(() => {
    hotelApi
      .getCountries()
      .then((list) =>
        setCountries(
          [...new Set(list.map((c) => c.country).filter((c): c is string => Boolean(c)))].sort(),
        ),
      )
      .catch(() => {});
  }, []);

  useEffect(() => {
    hotelApi
      .getAllHotels()
      .then(setHotels)
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : "Failed to load hotels"),
      );
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (hotels ?? []).filter((h) => {
      if (h.isActive === false) return false;
      if (countryFilter && h.country !== countryFilter) return false;
      if (starFilter && (h.starRating ?? 0) < Number(starFilter)) return false;
      if (
        q &&
        ![h.name, h.city, h.country, h.address].some((v) => v?.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [hotels, search, countryFilter, starFilter]);

  const prices = useHotelPrices(filtered);

  return (
    <>
      <AdminPageHeader
        title="Explore Hotels"
        description="Search the Liberasen hotel catalog and open a property to create a booking."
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
          onChange={(e) => setCountryFilter(e.target.value)}
          options={[
            { value: "", label: "All countries" },
            ...countries.map((c) => ({ value: c, label: c })),
          ]}
        />
        <Select
          aria-label="Filter by star rating"
          value={starFilter}
          onChange={(e) => setStarFilter(e.target.value)}
          options={STAR_OPTIONS}
        />
      </div>

      {error && <EmptyState title="Hotels unavailable" description={error} />}
      {!error && hotels === null && <Spinner label="Loading hotels…" />}
      {!error && hotels !== null && filtered.length === 0 && (
        <EmptyState title="No hotels found" description="Try adjusting your search or filters." />
      )}

      {filtered.length > 0 && (
        <>
          <p className="hotels-page__count">
            {filtered.length} hotel{filtered.length === 1 ? "" : "s"}
          </p>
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
        </>
      )}
    </>
  );
};
