import "./RatingStars.scss";

interface RatingStarsProps {
  value: number | null | undefined;
  max?: number;
  size?: "sm" | "md";
}

export const RatingStars = ({ value, max = 5, size = "md" }: RatingStarsProps) => {
  const rating = value ?? 0;
  return (
    <span className={`rating rating--${size}`} aria-label={`Rated ${rating.toFixed(1)} out of ${max}`}>
      <span className="rating__stars" aria-hidden="true">
        {Array.from({ length: max }, (_, i) => {
          const fill = Math.min(Math.max(rating - i, 0), 1);
          return (
            <span key={i} className="rating__star">
              <span className="rating__star-bg">★</span>
              <span className="rating__star-fill" style={{ width: `${fill * 100}%` }}>
                ★
              </span>
            </span>
          );
        })}
      </span>
      <span className="rating__value">{rating > 0 ? rating.toFixed(1) : "New"}</span>
    </span>
  );
};
