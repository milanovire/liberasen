import { useEffect, useMemo, useState } from "react";
import { hotelApi } from "../../../entities/hotel/api/hotelApi";
import type { Hotel } from "../../../entities/hotel/model/types";
import { HotelCard } from "../../../entities/hotel/ui/HotelCard";
import { useHotelPrices } from "../../../entities/hotel/model/useHotelPrices";
import { SectionHeading } from "../../../shared/ui/SectionHeading";
import { Spinner } from "../../../shared/ui/Spinner";
import { EmptyState } from "../../../shared/ui/EmptyState";
import "./HotelsSection.scss";

const TOP_COUNT = 6;

export const HotelsSection = () => {
  const [hotels, setHotels] = useState<Hotel[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    hotelApi
      .getHotels()
      .then((data) =>
        setHotels(
          [...data]
            .filter((h) => h.isActive !== false)
            .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
            .slice(0, TOP_COUNT),
        ),
      )
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : "Failed to load hotels"),
      );
  }, []);

  const prices = useHotelPrices(hotels ?? []);

  const topHotels = useMemo(() => hotels ?? [], [hotels]);

  return (
    <section className="hotels-section section" id="hotels">
      <SectionHeading
        eyebrow="Find your perfect stay"
        title="Top Rated Hotels"
        description="Hand-picked stays with the highest guest ratings across the globe."
        linkTo="/hotels"
        linkLabel="View All Hotels"
      />

      {error && <EmptyState title="Hotels unavailable" description={error} />}
      {!error && !topHotels.length && hotels === null && <Spinner label="Loading hotels…" />}
      {!error && hotels !== null && topHotels.length === 0 && (
        <EmptyState title="No hotels yet" description="Hotels will appear here soon." />
      )}

      {topHotels.length > 0 && (
        <div className="hotels-section__grid">
          {topHotels.map((hotel) => (
            <HotelCard
              key={hotel.id}
              hotel={hotel}
              minPrice={prices[hotel.id]?.minPrice}
              currency={prices[hotel.id]?.currency}
            />
          ))}
        </div>
      )}
    </section>
  );
};
