import type { ReactNode } from "react";
import "./Badge.scss";

type BadgeTone = "green" | "blue" | "amber" | "red" | "gray";

export const Badge = ({ tone = "gray", children }: { tone?: BadgeTone; children: ReactNode }) => (
  <span className={`badge badge--${tone}`}>{children}</span>
);
