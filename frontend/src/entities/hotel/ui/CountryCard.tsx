import { Link } from "react-router-dom";
import type { Country } from "../model/types";
import { RatingStars } from "../../../shared/ui/RatingStars";
import "./CountryCard.scss";

interface CountryCardProps {
  country: Country;
}

export const CountryCard = ({ country }: CountryCardProps) => (
  <Link to={`/hotels?country=${encodeURIComponent(country.country)}`} className="country-card">
    {country.image ? (
      <img className="country-card__image" src={country.image} alt={country.country} loading="lazy" />
    ) : (
      <div className="country-card__image country-card__image--fallback">
        <span>{country.country.charAt(0)}</span>
      </div>
    )}
    <div className="country-card__overlay" />
    <div className="country-card__content">
      <h3 className="country-card__name">{country.country}</h3>
      <p className="country-card__city">{country.city ?? ""}</p>
      {country.description && <p className="country-card__desc">{country.description}</p>}
      <div className="country-card__meta">
        <RatingStars value={country.averageRating} size="sm" />
        <span className="country-card__count">
          {country.hotelCount ?? 0} hotel{country.hotelCount === 1 ? "" : "s"}
        </span>
      </div>
    </div>
  </Link>
);
