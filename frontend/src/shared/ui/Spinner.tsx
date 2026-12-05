import "./Spinner.scss";

export const Spinner = ({ label = "Loading…" }: { label?: string }) => (
  <div className="spinner" role="status" aria-label={label}>
    <span className="spinner__ring" />
    <span className="spinner__label">{label}</span>
  </div>
);
