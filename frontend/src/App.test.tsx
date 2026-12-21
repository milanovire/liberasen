import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import App from "./App";

vi.mock("./pages/home/ui/HomePage", () => ({ HomePage: () => <div>HOME PAGE</div> }));
vi.mock("./pages/destinations/ui/DestinationsPage", () => ({ DestinationsPage: () => <div>DESTINATIONS</div> }));
vi.mock("./pages/hotels/ui/HotelsPage", () => ({ HotelsPage: () => <div>HOTELS</div> }));
vi.mock("./pages/hotel/ui/HotelDetailsPage", () => ({ HotelDetailsPage: () => <div>HOTEL DETAILS</div> }));
vi.mock("./pages/about/ui/AboutPage", () => ({ AboutPage: () => <div>ABOUT</div> }));
vi.mock("./pages/login/ui/LoginPage", () => ({ LoginPage: () => <div>LOGIN</div> }));
vi.mock("./pages/register/ui/RegisterPage", () => ({ RegisterPage: () => <div>REGISTER</div> }));
vi.mock("./pages/forgot-password/ui/ForgotPasswordPage", () => ({ ForgotPasswordPage: () => <div>FORGOT</div> }));
vi.mock("./pages/profile/ui/ProfilePage", () => ({ ProfilePage: () => <div>PROFILE</div> }));
vi.mock("./pages/bookings/ui/BookingsPage", () => ({ BookingsPage: () => <div>BOOKINGS</div> }));
vi.mock("./pages/admin/ui/AdminLayout", () => ({ AdminLayout: () => <div>ADMIN LAYOUT</div> }));
vi.mock("./pages/admin/ui/pages/DashboardPage", () => ({ AdminDashboardPage: () => <div>ADMIN DASH</div> }));
vi.mock("./pages/admin/ui/pages/UsersPage", () => ({ AdminUsersPage: () => <div>ADMIN USERS</div> }));
vi.mock("./pages/admin/ui/pages/HotelsPage", () => ({ AdminHotelsPage: () => <div>ADMIN HOTELS</div> }));
vi.mock("./pages/admin/ui/pages/OrdersPage", () => ({ AdminOrdersPage: () => <div>ADMIN ORDERS</div> }));
vi.mock("./pages/admin/ui/pages/TravelAgentsPage", () => ({ AdminTravelAgentsPage: () => <div>ADMIN AGENTS</div> }));
vi.mock("./pages/admin/ui/pages/NotificationsPage", () => ({ AdminNotificationsPage: () => <div>ADMIN NOTIFS</div> }));
vi.mock("./pages/admin/ui/pages/AnalyticsPage", () => ({ AdminAnalyticsPage: () => <div>ADMIN ANALYTICS</div> }));
vi.mock("./pages/admin/ui/pages/SecurityLogsPage", () => ({ AdminSecurityLogsPage: () => <div>ADMIN LOGS</div> }));

describe("App", () => {
  it("renders home page at /", () => {
    window.history.pushState({}, "", "/");
    render(<App />);
    expect(screen.getByText("HOME PAGE")).toBeInTheDocument();
  });

  it("renders not found page for unknown route", () => {
    window.history.pushState({}, "", "/nonexistent");
    render(<App />);
    expect(screen.getByText("Page not found")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to Home" })).toHaveAttribute("href", "/");
  });

  it("redirects /profile guests to login", () => {
    window.history.pushState({}, "", "/profile");
    render(<App />);
    expect(screen.getByText("LOGIN")).toBeInTheDocument();
  });
});
