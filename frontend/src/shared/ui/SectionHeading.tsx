import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import "./SectionHeading.scss";

interface SectionHeadingProps {
  eyebrow: string;
  title: ReactNode;
  description?: string;
  linkTo?: string;
  linkLabel?: string;
}

export const SectionHeading = ({ eyebrow, title, description, linkTo, linkLabel }: SectionHeadingProps) => (
  <div className="section-heading">
    <div className="section-heading__text">
      <span className="section-heading__eyebrow">{eyebrow}</span>
      <h2 className="section-heading__title">{title}</h2>
      {description && <p className="section-heading__description">{description}</p>}
    </div>
    {linkTo && linkLabel && (
      <Link to={linkTo} className="section-heading__link">
        {linkLabel} <span aria-hidden="true">→</span>
      </Link>
    )}
  </div>
);
