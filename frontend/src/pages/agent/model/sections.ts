import iconDashboard from "../../../shared/images/dashboard.png";
import iconUsers from "../../../shared/images/users.png";
import iconBookings from "../../../shared/images/bookings.png";
import iconHotels from "../../../shared/images/hotels.png";
import iconOrders from "../../../shared/images/orders.png";
import iconAnalytics from "../../../shared/images/analytics.png";
import iconProfile from "../../../shared/images/avatar.png";

export interface AgentSection {
  id: string;
  label: string;
  to: string;
  end?: boolean;
  icon: string;
}

export const AGENT_SECTIONS: AgentSection[] = [
  { id: "dashboard", label: "Dashboard", to: "/agent", end: true, icon: iconDashboard },
  { id: "clients", label: "My Clients", to: "/agent/clients", icon: iconUsers },
  { id: "bookings", label: "Bookings", to: "/agent/bookings", icon: iconBookings },
  { id: "explore", label: "Explore Hotels", to: "/agent/explore", icon: iconHotels },
  { id: "orders", label: "Orders", to: "/agent/orders", icon: iconOrders },
  { id: "analytics", label: "Analytics", to: "/agent/analytics", icon: iconAnalytics },
  { id: "settings", label: "Profile & Settings", to: "/agent/settings", icon: iconProfile },
];

export const DEFAULT_QUICK_ACCESS: string[] = [
  "dashboard",
  "clients",
  "bookings",
  "explore",
];

export const sectionById = (id: string): AgentSection | undefined =>
  AGENT_SECTIONS.find((s) => s.id === id);
