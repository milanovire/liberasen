import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ProfilePage } from "./profile/ui/ProfilePage";

vi.mock("../widgets/header/ui/Header", () => ({ Header: () => null }));
vi.mock("../widgets/footer/ui/Footer", () => ({ Footer: () => null }));
vi.mock("../features/profile/ui/ProfileForm", () => ({
  ProfileForm: () => <div data-testid="profile-form" />,
}));

const authState = vi.hoisted(() => ({
  user: { id: 1, email: "u@x.com", firstName: "Ann", lastName: "Lee", role: "USER", travelAgentId: null } as null | object,
}));

vi.mock("../features/auth/model/AuthContext", () => ({
  useAuth: () => authState,
}));

describe("ProfilePage", () => {
  beforeEach(() => {
    authState.user = { id: 1, email: "u@x.com", firstName: "Ann", lastName: "Lee", role: "USER", travelAgentId: null };
  });

  it("greets user by first name", () => {
    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>,
    );
    expect(screen.getByText("Hello, Ann")).toBeInTheDocument();
    expect(screen.getByTestId("profile-form")).toBeInTheDocument();
  });

  it("falls back to Traveler", () => {
    authState.user = null;
    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>,
    );
    expect(screen.getByText("Hello, Traveler")).toBeInTheDocument();
  });
});
