import { useState } from "react";
import { Link } from "react-router-dom";
import type { Hotel } from "../model/types";
import { parseStringArray } from "../../../shared/lib/json";
import { resolveMediaUrl } from "../../../shared/lib/media";
import { RatingStars } from "../../../shared/ui/RatingStars";
import "./HotelCard.scss";

interface HotelCardProps {
  hotel: Hotel;
  minPrice?: number | null;
  currency?: string | null;
}

export const HotelImage = ({
  photos,
  alt,
  className = "",
}: {
  photos: string | null;
  alt: string;
  className?: string;
}) => {
  const [failed, setFailed] = useState(false);
  const src = resolveMediaUrl(parseStringArray(photos)[0] ?? null);

  if (!src || failed) {
    return (
      <div className={`hotel-image hotel-image--fallback ${className}`} aria-label={alt}>
        <span>{alt.charAt(0).toUpperCase()}</span>
      </div>
    );
  }

  return (
    <img
      className={`hotel-image ${className}`}
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
};

export const HotelCard = ({ hotel, minPrice, currency }: HotelCardProps) => {
  const location = [hotel.city, hotel.country].filter(Boolean).join(", ");

  return (
    <Link to={`/hotels/${hotel.id}`} className="hotel-card">
      <div className="hotel-card__media">
        <HotelImage photos={hotel.photos ?? null} alt={hotel.name} />
        {hotel.starRating != null && hotel.starRating > 0 && (
          <span className="hotel-card__stars">{"★".repeat(Math.min(hotel.starRating, 5))}</span>
        )}
      </div>
      <div className="hotel-card__body">
        <div className="hotel-card__top">
          <h3 className="hotel-card__name">{hotel.name}</h3>
          <RatingStars value={hotel.rating} size="sm" />
        </div>
        <p className="hotel-card__location">{location || "Location unavailable"}</p>
        <div className="hotel-card__footer">
          {minPrice != null ? (
            <span className="hotel-card__price">
              from <strong>{new Intl.NumberFormat("en-US", { style: "currency", currency: currency ?? "USD", maximumFractionDigits: 0 }).format(minPrice)}</strong>
              <small>/ night</small>
            </span>
          ) : (
            <span className="hotel-card__price hotel-card__price--muted">View rates</span>
          )}
          <span className="hotel-card__cta">View →</span>
        </div>
      </div>
    </Link>
  );
};
