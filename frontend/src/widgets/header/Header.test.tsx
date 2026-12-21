import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Header } from "./ui/Header";

const authState = vi.hoisted(() => ({
  user: null as null | { 
    id: number; 
    email: string; 
    firstName: string; 
    lastName: string; 
    role: string; 
    travelAgentId: number | null 
  },
  isAuthenticated: false,
  logout: vi.fn(),
}));

vi.mock("../../features/auth/model/AuthContext", () => ({
  useAuth: () => authState,
}));

vi.mock("./ui/NotificationBell", () => ({
  NotificationBell: () => <div data-testid="bell" />,
}));

const renderHeader = () =>
  render(
    <MemoryRouter>
      <Header />
    </MemoryRouter>,
  );

describe("Header", () => {
  beforeEach(() => {
    authState.user = null;
    authState.isAuthenticated = false;
    vi.clearAllMocks();
  });

  it("renders logo and navigation", () => {
    renderHeader();
    expect(screen.getByRole("link", { name: /Liberasen/ })).toHaveAttribute("href", "/");
    for (const label of ["Home", "Destinations", "Hotels", "About Us"]) {
      expect(screen.getByRole("link", { name: label })).toBeInTheDocument();
    }
    expect(screen.getByTestId("bell")).toBeInTheDocument();
  });

  it("shows sign in/up when logged out", () => {
    renderHeader();
    expect(screen.getByRole("link", { name: "Sign In" })).toHaveAttribute("href", "/login");
    expect(screen.getByRole("link", { name: "Sign Up" })).toHaveAttribute("href", "/register");
  });

  it("shows user menu for regular user", () => {
    authState.isAuthenticated = true;
    authState.user = { id: 1, email: "u@x.com", firstName: "Ann", lastName: "Lee", role: "USER", travelAgentId: null };
    const { container } = renderHeader();
    expect(screen.getByRole("link", { name: "My Bookings" })).toHaveAttribute("href", "/bookings");
    expect(screen.queryByRole("link", { name: "Admin Panel" })).toBeNull();
    expect(container.querySelector('a[href="/profile"]')).not.toBeNull();
  });

  it("shows admin link for admin and hides bookings", () => {
    authState.isAuthenticated = true;
    authState.user = { id: 2, email: "a@x.com", firstName: "Root", lastName: "Admin", role: "ADMIN", travelAgentId: null };
    renderHeader();
    expect(screen.getByRole("link", { name: "Admin Panel" })).toHaveAttribute("href", "/admin");
    expect(screen.queryByRole("link", { name: "My Bookings" })).toBeNull();
  });

  it("logout button calls logout", () => {
    authState.isAuthenticated = true;
    authState.user = { id: 1, email: "u@x.com", firstName: "Ann", lastName: "Lee", role: "USER", travelAgentId: null };
    renderHeader();
    fireEvent.click(screen.getByRole("button", { name: "Log out" }));
    expect(authState.logout).toHaveBeenCalled();
  });

  it("burger toggles menu class", () => {
    renderHeader();
    const burger = screen.getByRole("button", { name: "Toggle menu" });
    fireEvent.click(burger);
    expect(burger.className).toContain("header__burger--open");
    fireEvent.click(burger);
    expect(burger.className).not.toContain("header__burger--open");
  });
});
