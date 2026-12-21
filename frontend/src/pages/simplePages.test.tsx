import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AboutPage } from "./about/ui/AboutPage";
import { LoginPage } from "./login/ui/LoginPage";
import { RegisterPage } from "./register/ui/RegisterPage";
import { ForgotPasswordPage } from "./forgot-password/ui/ForgotPasswordPage";
import { HomePage } from "./home/ui/HomePage";
import { hotelApi } from "../entities/hotel/api/hotelApi";

vi.mock("../widgets/header/ui/Header", () => ({
  Header: () => <header data-testid="header" />,
}));
vi.mock("../widgets/footer/ui/Footer", () => ({
  Footer: () => <footer data-testid="footer" />,
}));

const authMocks = vi.hoisted(() => ({
  login: vi.fn(),
  register: vi.fn(),
  user: null,
  isAuthenticated: false,
  isLoading: false,
}));

vi.mock("../features/auth/model/AuthContext", () => ({
  useAuth: () => authMocks,
}));

vi.mock("../entities/user/api/userApi", () => ({
  authApi: { forgotPassword: vi.fn(), resetPassword: vi.fn() },
}));

vi.mock("../entities/hotel/api/hotelApi", () => ({
  hotelApi: {
    getCountries: vi.fn(),
    getAllHotels: vi.fn(),
    getHotelRooms: vi.fn(),
  },
}));

const getCountriesMock = vi.mocked(hotelApi.getCountries);
const getAllMock = vi.mocked(hotelApi.getAllHotels);
const getRoomsMock = vi.mocked(hotelApi.getHotelRooms);

const withRouter = (ui: React.ReactElement, route = "/") =>
  render(<MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>);

describe("static pages", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getCountriesMock.mockResolvedValue([]);
    getAllMock.mockResolvedValue([]);
    getRoomsMock.mockResolvedValue([]);
  });

  it("AboutPage renders content", () => {
    withRouter(<AboutPage />);
    expect(screen.getByText("About Us")).toBeInTheDocument();
    expect(screen.getByText("Our Mission")).toBeInTheDocument();
    expect(screen.getByText("What We Do")).toBeInTheDocument();
    expect(screen.getByText("How It Works")).toBeInTheDocument();
  });

  it("LoginPage renders form", () => {
    withRouter(<LoginPage />, "/login");
    expect(screen.getByRole("heading", { name: "Sign In" })).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Sign In" }).length).toBeGreaterThan(0);
  });

  it("RegisterPage renders form", () => {
    withRouter(<RegisterPage />, "/register");
    expect(screen.getByText("Create your account")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create Account" })).toBeInTheDocument();
  });

  it("ForgotPasswordPage renders form", () => {
    withRouter(<ForgotPasswordPage />, "/forgot-password");
    expect(screen.getByText("Reset Password")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send verification code" })).toBeInTheDocument();
  });

  it("HomePage composes all sections", async () => {
    getCountriesMock.mockResolvedValue([
      { country: "France", city: "Paris", averageRating: 4, hotelCount: 2, image: null, description: null },
    ]);
    getAllMock.mockResolvedValue([
      { id: 1, name: "Top Hotel", address: null, city: "Nice", country: "FR", description: null, rating: 5, starRating: 5, amenities: null, photos: null, isActive: true, createdAt: null, updatedAt: null },
    ]);
    withRouter(<HomePage />);
    expect(screen.getByText("YOUR JOURNEY STARTS HERE")).toBeInTheDocument();
    expect(screen.getByText("Top Rated Hotels")).toBeInTheDocument();
    expect(screen.getByText("Top Destinations")).toBeInTheDocument();
    expect(await screen.findAllByText("France")).not.toHaveLength(0);
    expect(screen.getByText(/Ready to/)).toBeInTheDocument();
    expect(screen.getByText(/Why Choose/)).toBeInTheDocument();
  });
});
