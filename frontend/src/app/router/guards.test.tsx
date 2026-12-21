import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { RequireAuth, RequireAdmin, GuestOnly, AuthLoading } from "./RequireAuth";

const authState = vi.hoisted(() => ({
  isAuthenticated: false,
  user: null as null | { role: string },
}));

vi.mock("../../features/auth/model/AuthContext", () => ({
  useAuth: () => authState,
}));

const LocationProbe = () => {
  const loc = useLocation();
  return <div data-testid="loc">{loc.pathname}|{String((loc.state as any)?.from)}</div>;
};

const renderAt = (element: React.ReactElement, path: string, state?: unknown) =>
  render(
    <MemoryRouter initialEntries={[{ pathname: path, state }]}>
      <Routes>
        <Route path="/login" element={<LocationProbe />} />
        <Route path="/" element={<LocationProbe />} />
        <Route path="/profile" element={<LocationProbe />} />
        <Route path="/admin" element={element} />
        <Route path="/secret" element={element} />
      </Routes>
    </MemoryRouter>,
  );

describe("route guards", () => {
  beforeEach(() => {
    authState.isAuthenticated = false;
    authState.user = null;
  });

  it("RequireAuth redirects guests to login with from state", () => {
    renderAt(
      <RequireAuth>
        <div>protected</div>
      </RequireAuth>,
      "/secret",
    );
    expect(screen.getByTestId("loc")).toHaveTextContent("/login|/secret");
  });

  it("RequireAuth renders children when authenticated", () => {
    authState.isAuthenticated = true;
    authState.user = { role: "USER" };
    renderAt(
      <RequireAuth>
        <div>protected</div>
      </RequireAuth>,
      "/secret",
    );
    expect(screen.getByText("protected")).toBeInTheDocument();
  });

  it("RequireAdmin redirects non-admins home", () => {
    authState.isAuthenticated = true;
    authState.user = { role: "USER" };
    renderAt(
      <RequireAdmin>
        <div>admin only</div>
      </RequireAdmin>,
      "/admin",
    );
    expect(screen.getByTestId("loc")).toHaveTextContent("/|");
  });

  it("RequireAdmin renders for admins", () => {
    authState.isAuthenticated = true;
    authState.user = { role: "ADMIN" };
    renderAt(
      <RequireAdmin>
        <div>admin only</div>
      </RequireAdmin>,
      "/admin",
    );
    expect(screen.getByText("admin only")).toBeInTheDocument();
  });

  it("GuestOnly redirects authenticated users to from/profile", () => {
    authState.isAuthenticated = true;
    authState.user = { role: "USER" };
    renderAt(
      <GuestOnly>
        <div>guest page</div>
      </GuestOnly>,
      "/secret",
      { from: "/profile" },
    );
    expect(screen.getByTestId("loc")).toHaveTextContent("/profile");
  });

  it("GuestOnly redirects to /profile by default", () => {
    authState.isAuthenticated = true;
    authState.user = { role: "USER" };
    renderAt(
      <GuestOnly>
        <div>guest page</div>
      </GuestOnly>,
      "/secret",
    );
    expect(screen.getByTestId("loc")).toHaveTextContent("/profile");
  });

  it("GuestOnly renders for guests", () => {
    renderAt(
      <GuestOnly>
        <div>guest page</div>
      </GuestOnly>,
      "/secret",
    );
    expect(screen.getByText("guest page")).toBeInTheDocument();
  });

  it("AuthLoading renders spinner", () => {
    render(<AuthLoading />);
    expect(screen.getByLabelText("Checking session…")).toBeInTheDocument();
  });
});
