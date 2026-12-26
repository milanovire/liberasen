import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { hotelApi } from "../../../../entities/hotel/api/hotelApi";
import { userApiClient } from "../../../../entities/user/api/userApi";
import type { Hotel, Room } from "../../../../entities/hotel/model/types";
import type { AgentClientProfile } from "../../../../entities/user/model/types";
import { HotelImage } from "../../../../entities/hotel/ui/HotelCard";
import { HotelMap } from "../../../../entities/hotel/ui/HotelMap";
import { useHotelPrices } from "../../../../entities/hotel/model/useHotelPrices";
import { CreateBookingModal } from "../components/CreateBookingModal";
import { formatPrice } from "../../../../shared/lib/format";
import { errorMessage } from "../../../../shared/lib/error";
import { Input, Select } from "../../../../shared/ui/Input";
import { Button } from "../../../../shared/ui/Button";
import { Modal } from "../../../../shared/ui/Modal";
import { Spinner } from "../../../../shared/ui/Spinner";
import { EmptyState } from "../../../../shared/ui/EmptyState";
import { AdminPageHeader } from "../../../admin/ui/components/AdminUI";
import "./ExploreHotelsPage.scss";

const STAR_OPTIONS = [
  { value: "", label: "Any stars" },
  { value: "3", label: "3+ stars" },
  { value: "4", label: "4+ stars" },
  { value: "5", label: "5 stars" },
];

const toNumber = (value: number | string | null | undefined) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

export const AgentExploreHotelsPage = () => {
  const [hotels, setHotels] = useState<Hotel[] | null>(null);
  const [clients, setClients] = useState<AgentClientProfile[] | null>(null);
  const [countries, setCountries] = useState<string[]>([]);
  const [cities, setCities] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [countryFilter, setCountryFilter] = useState("");
  const [cityFilter, setCityFilter] = useState("");
  const [starFilter, setStarFilter] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [amenityFilter, setAmenityFilter] = useState("");
  const [selectedHotel, setSelectedHotel] = useState<Hotel | null>(null);
  const [rooms, setRooms] = useState<Room[] | null>(null);
  const [roomsError, setRoomsError] = useState<string | null>(null);
  const [booking, setBooking] = useState<{ hotel: Hotel; room: Room } | null>(null);

  useEffect(() => {
    hotelApi
      .getCountries()
      .then((list) => {
        setCountries([...new Set(list.map((c) => c.country).filter((c): c is string => Boolean(c)))].sort());
        setCities([...new Set(list.map((c) => c.city).filter((c): c is string => Boolean(c)))].sort());
      })
      .catch(() => {});
    hotelApi
      .getAllHotels()
      .then(setHotels)
      .catch((err: unknown) => setError(errorMessage(err)));
    userApiClient
      .getMyAgentClients()
      .then(setClients)
      .catch(() => setClients([]));
  }, []);

  const prices = useHotelPrices(hotels ?? []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const amenity = amenityFilter.trim().toLowerCase();
    const min = toNumber(minPrice);
    const max = toNumber(maxPrice);
    return (hotels ?? []).filter((h) => {
      if (h.isActive === false) return false;
      if (h.status && h.status !== "PUBLISHED") return false;
      if (countryFilter && h.country !== countryFilter) return false;
      if (cityFilter && h.city !== cityFilter) return false;
      if (starFilter && (h.starRating ?? 0) < Number(starFilter)) return false;
      const price = prices[h.id]?.minPrice;
      if (min != null && (price == null || price < min)) return false;
      if (max != null && (price != null && price > max)) return false;
      if (amenity && !(h.amenities ?? "").toLowerCase().includes(amenity)) return false;
      if (q && ![h.name, h.city, h.country, h.address, h.description].some((v) => v?.toLowerCase().includes(q))) {
        return false;
      }
      return true;
    });
  }, [hotels, prices, search, countryFilter, cityFilter, starFilter, minPrice, maxPrice, amenityFilter]);

  const openHotel = (hotel: Hotel) => {
    setSelectedHotel(hotel);
    setRooms(null);
    setRoomsError(null);
    hotelApi
      .getHotelRooms(hotel.id)
      .then(setRooms)
      .catch((err: unknown) => setRoomsError(errorMessage(err)));
  };

  const closeHotel = () => {
    setSelectedHotel(null);
    setRooms(null);
    setRoomsError(null);
  };

  const availableRooms = (rooms ?? []).filter((r) => r.isAvailable !== false && !r.onHold);
  const hasClients = (clients?.length ?? 0) > 0;

  return (
    <>
      <AdminPageHeader
        title="Explore Hotels"
        description="Search published hotels, inspect availability, and book a room for an authorized client."
      />

      <div className="hotels-page__filters">
        <Input placeholder="Search by name, city or country…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <Select aria-label="Filter by country" value={countryFilter} onChange={(e) => setCountryFilter(e.target.value)} options={[{ value: "", label: "All countries" }, ...countries.map((c) => ({ value: c, label: c }))]} />
        <Select aria-label="Filter by city" value={cityFilter} onChange={(e) => setCityFilter(e.target.value)} options={[{ value: "", label: "All cities" }, ...cities.map((c) => ({ value: c, label: c }))]} />
        <Select aria-label="Filter by star rating" value={starFilter} onChange={(e) => setStarFilter(e.target.value)} options={STAR_OPTIONS} />
        <Input aria-label="Minimum price" type="number" min={0} placeholder="Min price" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} />
        <Input aria-label="Maximum price" type="number" min={0} placeholder="Max price" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} />
        <Input aria-label="Amenity" placeholder="Amenity (e.g. pool)" value={amenityFilter} onChange={(e) => setAmenityFilter(e.target.value)} />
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
            {filtered.map((hotel) => {
              const price = prices[hotel.id];
              const location = [hotel.city, hotel.country].filter(Boolean).join(", ");
              return (
                <button key={hotel.id} type="button" className="hotel-card agent-hotel-card" onClick={() => openHotel(hotel)}>
                  <div className="hotel-card__media">
                    <HotelImage photos={hotel.photos ?? null} alt={hotel.name} />
                    {hotel.starRating != null && hotel.starRating > 0 && (
                      <span className="hotel-card__stars">{"★".repeat(Math.min(hotel.starRating, 5))}</span>
                    )}
                  </div>
                  <div className="hotel-card__body">
                    <div className="hotel-card__top">
                      <h3 className="hotel-card__name">{hotel.name}</h3>
                    </div>
                    <p className="hotel-card__location">{location || "Location unavailable"}</p>
                    <div className="hotel-card__footer">
                      {price?.minPrice != null ? (
                        <span className="hotel-card__price">
                          from <strong>{formatPrice(price.minPrice, price.currency ?? "USD")}</strong>
                          <small>/ night</small>
                        </span>
                      ) : (
                        <span className="hotel-card__price hotel-card__price--muted">View rates</span>
                      )}
                      <span className="hotel-card__cta">Details →</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}

      <Modal open={selectedHotel !== null} onClose={closeHotel} title={selectedHotel?.name ?? "Hotel details"} wide>
        {selectedHotel && (
          <div className="agent-hotel-detail">
            <HotelMap hotel={selectedHotel} className="hotel-map--compact" />
            <div className="admin-detail">
              <div className="admin-detail__row"><span>Location</span><strong>{[selectedHotel.city, selectedHotel.country].filter(Boolean).join(", ") || selectedHotel.address || "—"}</strong></div>
              <div className="admin-detail__row"><span>Rating</span><strong>{selectedHotel.starRating ?? selectedHotel.rating ?? "—"}</strong></div>
              {selectedHotel.amenities && <div className="admin-detail__row"><span>Amenities</span><strong>{selectedHotel.amenities}</strong></div>}
              {selectedHotel.description && <div className="admin-detail__row"><span>Description</span><strong>{selectedHotel.description}</strong></div>}
            </div>

            <h3 className="admin-card__title" style={{ marginTop: 18 }}>Rooms & availability</h3>
            {roomsError && <EmptyState title="Rooms unavailable" description={roomsError} />}
            {rooms === null && !roomsError && <Spinner label="Loading rooms…" />}
            {rooms !== null && availableRooms.length === 0 && (
              <EmptyState title="No rooms available" description="This hotel has no rooms available for booking right now." />
            )}
            {availableRooms.length > 0 && (
              <div className="agent-room-list">
                {availableRooms.map((room) => (
                  <div key={room.id} className="agent-room-card">
                    <div>
                      <strong>{room.roomType ?? "Room"}{room.roomNumber ? ` · ${room.roomNumber}` : ""}</strong>
                      <div className="admin-muted">
                        {formatPrice(room.pricePerNight, room.currency ?? "USD")}/night
                        {room.maxOccupancy ? ` · up to ${room.maxOccupancy} guests` : ""}
                      </div>
                      {room.amenities && <div className="admin-muted">{room.amenities}</div>}
                    </div>
                    <Button
                      size="sm"
                      disabled={!hasClients}
                      onClick={() => setBooking({ hotel: selectedHotel, room })}
                    >
                      Book for client
                    </Button>
                  </div>
                ))}
              </div>
            )}
            {clients !== null && !hasClients && (
              <p className="admin-muted" style={{ marginTop: 12 }}>
                You need at least one authorized client before booking. <Link to="/agent/clients">Manage clients</Link>
              </p>
            )}
          </div>
        )}
      </Modal>

      <CreateBookingModal
        open={booking !== null}
        onClose={() => setBooking(null)}
        clients={clients ?? []}
        initialHotelId={booking?.hotel.id ?? null}
        initialRoomId={booking?.room.id ?? null}
        lockSelection
      />
    </>
  );
};
