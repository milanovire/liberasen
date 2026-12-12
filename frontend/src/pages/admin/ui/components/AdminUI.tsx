import type { ReactNode } from "react";
import { Badge } from "../../../../shared/ui/Badge";
import { EmptyState } from "../../../../shared/ui/EmptyState";
import { Input, Select } from "../../../../shared/ui/Input";
import type { BookingStatus } from "../../../../entities/booking/model/types";
import type { PaymentStatus } from "../../../../entities/order/model/types";
import type { NotificationStatus } from "../../../../entities/notification/model/types";
import type { UserRole } from "../../../../entities/user/model/types";
import "./AdminUI.scss";

export const AdminPageHeader = ({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) => (
  <div className="admin-page-header">
    <div>
      <h1 className="admin-page-header__title">{title}</h1>
      {description && <p className="admin-page-header__description">{description}</p>}
    </div>
    {actions && <div className="admin-page-header__actions">{actions}</div>}
  </div>
);

export const AdminCard = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <section className={`admin-card ${className}`}>{children}</section>
);

export const StatCard = ({
  label,
  value,
  hint,
  accent,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  accent?: "blue" | "green" | "amber" | "red";
}) => (
  <div className={`admin-stat ${accent ? `admin-stat--${accent}` : ""}`}>
    <span className="admin-stat__label">{label}</span>
    <span className="admin-stat__value">{value}</span>
    {hint && <span className="admin-stat__hint">{hint}</span>}
  </div>
);

type BadgeTone = "green" | "blue" | "amber" | "red" | "gray";

const bookingTone = (s: BookingStatus): BadgeTone =>
  s === "CONFIRMED" || s === "COMPLETED" || s === "PAID"
    ? "green"
    : s === "CANCELLED"
      ? "red"
      : "amber";

const paymentTone = (s: PaymentStatus): BadgeTone =>
  s === "COMPLETED"
    ? "green"
    : s === "FAILED" || s === "CANCELLED"
      ? "red"
      : s === "REFUNDED"
        ? "gray"
        : "amber";

const notificationTone = (s: NotificationStatus): BadgeTone =>
  s === "SENT" ? "green" : s === "FAILED" ? "red" : s === "RETRYING" ? "amber" : "blue";

const roleTone = (r: UserRole): BadgeTone =>
  r === "ADMIN" ? "red" : r === "MANAGER" ? "blue" : r === "TRAVEL_AGENT" ? "amber" : "gray";

export const BookingStatusBadge = ({ status }: { status: BookingStatus }) => (
  <Badge tone={bookingTone(status)}>{status}</Badge>
);

export const PaymentStatusBadge = ({ status }: { status: PaymentStatus }) => (
  <Badge tone={paymentTone(status)}>{status}</Badge>
);

export const NotificationStatusBadge = ({ status }: { status: NotificationStatus }) => (
  <Badge tone={notificationTone(status)}>{status}</Badge>
);

export const RoleBadge = ({ role }: { role: UserRole }) => <Badge tone={roleTone(role)}>{role}</Badge>;

export const ActiveBadge = ({ active }: { active: boolean }) => (
  <Badge tone={active ? "green" : "red"}>{active ? "Active" : "Disabled"}</Badge>
);

export interface Column<T> {
  key: string;
  header: ReactNode;
  render: (row: T) => ReactNode;
  className?: string;
}

export const AdminTable = <T,>({
  columns,
  rows,
  rowKey,
  emptyTitle = "No data",
  emptyDescription,
  onRowClick,
}: {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string | number;
  emptyTitle?: string;
  emptyDescription?: string;
  onRowClick?: (row: T) => void;
}) => {
  if (rows.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }
  return (
    <div className="admin-table-wrap">
      <table className="admin-table">
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} className={c.className}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={rowKey(row)}
              className={onRowClick ? "admin-table__row--clickable" : undefined}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
            >
              {columns.map((c) => (
                <td key={c.key} className={c.className}>
                  {c.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export const AdminToolbar = ({
  search,
  onSearch,
  searchPlaceholder = "Search…",
  children,
}: {
  search?: string;
  onSearch?: (v: string) => void;
  searchPlaceholder?: string;
  children?: ReactNode;
}) => (
  <div className="admin-toolbar">
    {onSearch && (
      <div className="admin-toolbar__search">
        <Input
          placeholder={searchPlaceholder}
          value={search ?? ""}
          onChange={(e) => onSearch(e.target.value)}
        />
      </div>
    )}
    {children}
  </div>
);

export const FilterSelect = ({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) => (
  <div className="admin-toolbar__select">
    <Select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      options={options}
    />
  </div>
);

export interface BarDatum {
  label: string;
  value: number;
  color?: string;
}

export const BarChart = ({ data, height = 180 }: { data: BarDatum[]; height?: number }) => {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="admin-chart admin-chart--bar" style={{ height }}>
      {data.map((d) => (
        <div key={d.label} className="admin-chart__bar-col">
          <span className="admin-chart__bar-value">{d.value}</span>
          <div
            className="admin-chart__bar"
            style={{
              height: `${Math.max(4, (d.value / max) * 100)}%`,
              background: d.color ?? "var(--color-accent)",
            }}
            title={`${d.label}: ${d.value}`}
          />
          <span className="admin-chart__bar-label">{d.label}</span>
        </div>
      ))}
    </div>
  );
};

export const LineChart = ({
  data,
  height = 200,
}: {
  data: { label: string; value: number }[];
  height?: number;
}) => {
  const width = 600;
  const pad = 8;
  const max = Math.max(1, ...data.map((d) => d.value));
  const step = data.length > 1 ? (width - pad * 2) / (data.length - 1) : 0;
  const points = data.map((d, i) => {
    const x = pad + i * step;
    const y = height - pad - (d.value / max) * (height - pad * 2);
    return `${x},${y}`;
  });
  const areaPoints = `${pad},${height - pad} ${points.join(" ")} ${width - pad},${height - pad}`;
  return (
    <div className="admin-chart admin-chart--line">
      <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" style={{ height }}>
        <polygon points={areaPoints} className="admin-chart__area" />
        <polyline points={points.join(" ")} className="admin-chart__line" />
        {data.map((d, i) => (
          <circle
            key={d.label}
            cx={pad + i * step}
            cy={height - pad - (d.value / max) * (height - pad * 2)}
            r="3"
            className="admin-chart__dot"
          >
            <title>{`${d.label}: ${d.value}`}</title>
          </circle>
        ))}
      </svg>
      <div className="admin-chart__labels">
        {data.map((d) => (
          <span key={d.label}>{d.label}</span>
        ))}
      </div>
    </div>
  );
};

export const DonutChart = ({
  segments,
}: {
  segments: { label: string; value: number; color: string }[];
}) => {
  const total = segments.reduce((s, x) => s + x.value, 0);
  let acc = 0;
  const radius = 15.9155;
  const circles = segments.map((s) => {
    const pct = total > 0 ? (s.value / total) * 100 : 0;
    const dash = `${pct} ${100 - pct}`;
    const offset = -acc;
    acc += pct;
    return (
      <circle
        key={s.label}
        r={radius}
        cx="21"
        cy="21"
        fill="transparent"
        stroke={s.color}
        strokeWidth="4.5"
        strokeDasharray={dash}
        strokeDashoffset={offset}
      />
    );
  });
  return (
    <div className="admin-donut">
      <div className="admin-donut__chart">
        <svg viewBox="0 0 42 42" className="admin-donut__svg">
          <circle r={radius} cx="21" cy="21" fill="transparent" stroke="var(--color-surface-secondary)" strokeWidth="4.5" />
          {circles}
        </svg>
        <div className="admin-donut__center">
          <strong>{total}</strong>
          <span>total</span>
        </div>
      </div>
      <ul className="admin-donut__legend">
        {segments.map((s) => (
          <li key={s.label}>
            <span className="admin-donut__dot" style={{ background: s.color }} />
            <span className="admin-donut__label">{s.label}</span>
            <strong>{s.value}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
};

export const AdminError = ({ message, onRetry }: { message: string; onRetry?: () => void }) => (
  <EmptyState
    title="Something went wrong"
    description={message}
    action={
      onRetry ? (
        <button type="button" className="btn btn--secondary btn--sm" onClick={onRetry}>
          Retry
        </button>
      ) : undefined
    }
  />
);
