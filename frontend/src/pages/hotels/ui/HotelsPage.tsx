import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Header } from "../../../widgets/header/ui/Header";
import { Footer } from "../../../widgets/footer/ui/Footer";
import { hotelApi } from "../../../entities/hotel/api/hotelApi";
import type { Hotel, HotelSearchResult } from "../../../entities/hotel/model/types";
import { HotelCard } from "../../../entities/hotel/ui/HotelCard";
import { useHotelPrices } from "../../../entities/hotel/model/useHotelPrices";
import { SectionHeading } from "../../../shared/ui/SectionHeading";
import { Input, Select } from "../../../shared/ui/Input";
import { Spinner } from "../../../shared/ui/Spinner";
import { EmptyState } from "../../../shared/ui/EmptyState";
import "./HotelsPage.scss";

const PAGE_SIZE = 12;
const SEARCH_DEBOUNCE_MS = 400;

const STAR_OPTIONS = [
  { value: "", label: "Any stars" },
  { value: "3", label: "3+ stars" },
  { value: "4", label: "4+ stars" },
  { value: "5", label: "5 stars" },
];

const hotelIdFromSearchId = (id: string): number | null => {
  const match = /^hotel:(\d+)$/.exec(id);
  return match ? Number(match[1]) : null;
};

const enrichSearchResults = async (results: HotelSearchResult[]): Promise<Hotel[]> => {
  const hotels = await Promise.all(
    results
      .filter((r) => r.fields?.isActive !== "false")
      .map(async (r) => {
        const hotelId = hotelIdFromSearchId(r.id);
        if (hotelId === null) return null;
        try {
          return await hotelApi.getHotel(hotelId);
        } catch {
          return null;
        }
      }),
  );
  return hotels.filter((h): h is Hotel => h !== null);
};

interface PageData {
  hotels: Hotel[];
  totalPages: number;
  totalElements: number;
}

export const HotelsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const countryFilter = searchParams.get("country") ?? "";

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [starFilter, setStarFilter] = useState("");
  const [page, setPage] = useState(0);

  const [pageData, setPageData] = useState<PageData | null>(null);
  const [allHotels, setAllHotels] = useState<Hotel[] | null>(null);
  const [countries, setCountries] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const filteredMode = Boolean(countryFilter || starFilter);
  const hasActiveFilters = Boolean(search || starFilter || countryFilter);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(0);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    hotelApi
      .getCountries()
      .then((list) =>
        setCountries(
          [
            ...new Set(
              list.map((c) => c.country).filter((c): c is string => Boolean(c)),
            ),
          ].sort(),
        ),
      )
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!filteredMode) {
      setAllHotels(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    hotelApi
      .getAllHotels()
      .then((data) => {
        if (!cancelled) {
          setAllHotels(data);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load hotels");
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [filteredMode]);

  useEffect(() => {
    if (filteredMode) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    const q = debouncedSearch;
    const request = q
      ? hotelApi
          .searchHotels({ q, page, size: PAGE_SIZE })
          .then(async (resultPage) => ({
            hotels: await enrichSearchResults(resultPage.content),
            totalPages: resultPage.totalPages,
            totalElements: resultPage.totalElements,
          }))
      : hotelApi
          .getHotels({ page, size: PAGE_SIZE, sort: "rating,desc" })
          .then((p) => ({
            hotels: p.content,
            totalPages: p.totalPages,
            totalElements: p.totalElements,
          }));

    request
      .then((data) => {
        if (cancelled) return;
        if (data.hotels.length === 0 && page > 0 && data.totalPages > 0) {
          setPage(data.totalPages - 1);
          return;
        }
        setPageData(data);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load hotels");
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [filteredMode, debouncedSearch, page]);

  const filteredAll = useMemo(() => {
    if (!allHotels) return [];
    const q = search.trim().toLowerCase();
    return allHotels.filter((h) => {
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
  }, [allHotels, search, starFilter, countryFilter]);

  const displayed = filteredMode ? filteredAll : (pageData?.hotels ?? []);
  const totalPages = filteredMode ? 0 : (pageData?.totalPages ?? 0);
  const totalElements = filteredMode ? filteredAll.length : (pageData?.totalElements ?? 0);

  const prices = useHotelPrices(displayed);

  const clearFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setStarFilter("");
    setPage(0);
    setSearchParams({});
  };

  const isInitialLoading = loading && displayed.length === 0 && pageData === null && allHotels === null;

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
            onChange={(e) => {
              setSearchParams(e.target.value ? { country: e.target.value } : {});
              setPage(0);
            }}
            options={[
              { value: "", label: "All countries" },
              ...countries.map((c) => ({ value: c, label: c })),
            ]}
          />
          <Select
            aria-label="Filter by star rating"
            value={starFilter}
            onChange={(e) => {
              setStarFilter(e.target.value);
              setPage(0);
            }}
            options={STAR_OPTIONS}
          />
          {hasActiveFilters && (
            <button type="button" className="hotels-page__clear" onClick={clearFilters}>
              Clear
            </button>
          )}
        </div>

        {error && <EmptyState title="Hotels unavailable" description={error} />}
        {!error && isInitialLoading && <Spinner label="Loading hotels…" />}
        {!error && !isInitialLoading && displayed.length === 0 && (
          <EmptyState
            title="No hotels found"
            description="Try adjusting your search or filters."
            action={
              hasActiveFilters ? (
                <button type="button" className="hotels-page__clear" onClick={clearFilters}>
                  Clear filters
                </button>
              ) : undefined
            }
          />
        )}

        {displayed.length > 0 && (
          <>
            <p className="hotels-page__count">
              {totalElements} hotel{totalElements === 1 ? "" : "s"}
              {debouncedSearch ? ` matching “${debouncedSearch}”` : ""}
            </p>
            <div className="hotels-page__grid">
              {displayed.map((hotel) => (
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

        {!filteredMode && totalPages > 1 && (
          <div className="hotels-page__pagination">
            <button
              type="button"
              className="hotels-page__page-btn"
              disabled={page === 0}
              onClick={() => setPage((p) => p - 1)}
            >
              ← Prev
            </button>
            <span className="hotels-page__page-info">
              Page {page + 1} of {totalPages}
            </span>
            <button
              type="button"
              className="hotels-page__page-btn"
              disabled={page >= totalPages - 1}
              onClick={() => setPage((p) => p + 1)}
            >
              Next →
            </button>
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
                  onClick={() => {
                    setSearchParams({ country: c });
                    setPage(0);
                  }}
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
