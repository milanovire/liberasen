import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Header } from "../../../widgets/header/ui/Header";
import { Footer } from "../../../widgets/footer/ui/Footer";
import { hotelApi } from "../../../entities/hotel/api/hotelApi";
import type { Hotel, Room } from "../../../entities/hotel/model/types";
import { useAuth } from "../../../features/auth/model/AuthContext";
import { BookingModal } from "../../../features/booking/ui/BookingModal";
import { HotelImage } from "../../../entities/hotel/ui/HotelCard";
import { HotelMap } from "../../../entities/hotel/ui/HotelMap";
import { RatingStars } from "../../../shared/ui/RatingStars";
import { Badge } from "../../../shared/ui/Badge";
import { Button } from "../../../shared/ui/Button";
import { Spinner } from "../../../shared/ui/Spinner";
import { EmptyState } from "../../../shared/ui/EmptyState";
import { parseStringArray } from "../../../shared/lib/json";
import { formatPrice } from "../../../shared/lib/format";
import "./HotelDetailsPage.scss";

export const HotelDetailsPage = () => {
  const { id } = useParams<{ id: string }>();
  const hotelId = Number(id);
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();

  const [hotel, setHotel] = useState<Hotel | null>(null);
  const [rooms, setRooms] = useState<Room[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activePhoto, setActivePhoto] = useState(0);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);

  const loadRooms = () => {
    hotelApi
      .getHotelRooms(hotelId)
      .then(setRooms)
      .catch(() => setRooms([]));
  };

  useEffect(() => {
    if (!Number.isFinite(hotelId)) {
      setError("Invalid hotel id");
      return;
    }
    hotelApi
      .getHotel(hotelId)
      .then(setHotel)
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : "Failed to load hotel"),
      );
    loadRooms();
  }, [hotelId]);

  const photos = parseStringArray(hotel?.photos);
  const amenities = parseStringArray(hotel?.amenities);
  const location = [hotel?.city, hotel?.country].filter(Boolean).join(", ");

  const canBook = user?.role !== "ADMIN" && user?.role !== "MANAGER";

  const onBook = (room: Room) => {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: `/hotels/${hotelId}` } });
      return;
    }
    setSelectedRoom(room);
  };

  return (
    <>
      <Header />
      <main className="page hotel-details">
        {error && <EmptyState title="Hotel not found" description={error} />}
        {!error && hotel === null && <Spinner label="Loading hotel…" />}

        {hotel && (
          <>
            <nav className="hotel-details__crumbs">
              <Link to="/hotels">Hotels</Link>
              <span>/</span>
              <span>{hotel.name}</span>
            </nav>

            <div className="hotel-details__gallery">
              <div className="hotel-details__main-photo">
                <HotelImage
                  photos={JSON.stringify(photos[activePhoto] ? [photos[activePhoto]] : [])}
                  alt={hotel.name}
                />
              </div>
              {photos.length > 1 && (
                <div className="hotel-details__thumbs">
                  {photos.map((p, i) => (
                    <button
                      key={p + i}
                      type="button"
                      className={`hotel-details__thumb ${i === activePhoto ? "hotel-details__thumb--active" : ""}`}
                      onClick={() => setActivePhoto(i)}
                    >
                      <img src={p} alt="" loading="lazy" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="hotel-details__layout">
              <div className="hotel-details__info">
                <div className="hotel-details__title-row">
                  <div>
                    <h1 className="hotel-details__name">{hotel.name}</h1>
                    <p className="hotel-details__location">{location || hotel.address}</p>
                  </div>
                  <div className="hotel-details__rating">
                    <RatingStars value={hotel.rating} />
                    {hotel.starRating != null && (
                      <Badge tone="blue">{hotel.starRating}-star</Badge>
                    )}
                  </div>
                </div>

                {hotel.description && (
                  <p className="hotel-details__description">{hotel.description}</p>
                )}

                {amenities.length > 0 && (
                  <div className="hotel-details__amenities">
                    <h3>Amenities</h3>
                    <div className="hotel-details__amenity-list">
                      {amenities.map((a) => (
                        <span key={a} className="hotel-details__amenity">
                          {a}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="hotel-details__map">
                  <h3>Location</h3>
                  {(hotel.address || location) && (
                    <p className="hotel-details__address">
                      {[hotel.address, location].filter(Boolean).join(", ")}
                    </p>
                  )}
                  <HotelMap hotel={hotel} />
                </div>
              </div>

              <aside className="hotel-details__rooms">
                <h2 className="hotel-details__rooms-title">Rooms & Rates</h2>
                {rooms === null && <Spinner label="Loading rooms…" />}
                {rooms !== null && rooms.length === 0 && (
                  <p className="hotel-details__no-rooms">No rooms available right now.</p>
                )}
                {rooms?.map((room) => {
                  const roomAmenities = parseStringArray(room.amenities);
                  const available = room.isAvailable !== false;
                  const heldByOthers =
                    room.onHold === true &&
                    !(room.heldByUserIds ?? []).includes(user?.id ?? -1);
                  return (
                    <article key={room.id} className="room-card">
                      <div className="room-card__info">
                        <div className="room-card__top">
                          <h3>{room.roomType ?? "Standard Room"}</h3>
                          <Badge tone={heldByOthers ? "amber" : available ? "green" : "gray"}>
                            {heldByOthers ? "On hold" : available ? "Available" : "Unavailable"}
                          </Badge>
                        </div>
                        {heldByOthers && room.holdExpiresAt && (
                          <p className="room-card__held">
                            Held by another user until {new Date(room.holdExpiresAt).toLocaleTimeString()}
                          </p>
                        )}
                        {room.roomNumber && (
                          <p className="room-card__number">Room {room.roomNumber}</p>
                        )}
                        {room.description && <p className="room-card__desc">{room.description}</p>}
                        {roomAmenities.length > 0 && (
                          <p className="room-card__amenities">{roomAmenities.join(" · ")}</p>
                        )}
                        {room.maxOccupancy != null && (
                          <p className="room-card__occupancy">Up to {room.maxOccupancy} guests</p>
                        )}
                      </div>
                      <div className="room-card__side">
                        <span className="room-card__price">
                          {formatPrice(room.pricePerNight, room.currency ?? "USD")}
                          <small>/ night</small>
                        </span>
                        {canBook && (
                          <Button
                            size="sm"
                            disabled={!available || heldByOthers}
                            onClick={() => onBook(room)}
                          >
                            Book
                          </Button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </aside>
            </div>
          </>
        )}
      </main>
      <Footer />

      {canBook && (
        <BookingModal
          open={selectedRoom !== null}
          onClose={() => {
            setSelectedRoom(null);
            loadRooms();
          }}
          hotel={hotel}
          room={selectedRoom}
        />
      )}
    </>
  );
};
