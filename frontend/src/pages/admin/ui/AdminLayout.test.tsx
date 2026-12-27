import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { AdminLayout } from "./AdminLayout";
import { userApiClient } from "../../../entities/user/api/userApi";
import { hotelApi } from "../../../entities/hotel/api/hotelApi";

const logoutMock = vi.hoisted(() => vi.fn());

vi.mock("../../../features/auth/model/AuthContext", () => ({
  useAuth: () => ({
    user: {
      id: 1,
      email: "admin@liberasen.com",
      firstName: "Root",
      lastName: "Admin",
      role: "ADMIN",
      travelAgentId: null,
    },
    logout: logoutMock,
  }),
}));

vi.mock("../../../entities/user/api/userApi", () => ({
  userApiClient: {
    getAllUsers: vi.fn(),
  },
}));

vi.mock("../../../entities/hotel/api/hotelApi", () => ({
  hotelApi: {
    searchHotels: vi.fn(),
  },
}));

const getAllUsersMock = vi.mocked(userApiClient.getAllUsers);
const searchHotelsMock = vi.mocked(hotelApi.searchHotels);

const renderLayout = (initialEntries = ["/admin"]) =>
  render(
    <MemoryRouter initialEntries={initialEntries}>
      <Routes>
        <Route element={<AdminLayout />}>
          <Route path="/admin" element={<div>Dashboard outlet</div>} />
          <Route path="/admin/*" element={<div>Admin outlet</div>} />
        </Route>
        <Route path="/" element={<div>Home page</div>} />
      </Routes>
    </MemoryRouter>,
  );

describe("AdminLayout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getAllUsersMock.mockResolvedValue([]);
    searchHotelsMock.mockResolvedValue({ content: [] } as never);
  });

  it("renders sidebar nav, user info and outlet", () => {
    renderLayout();
    expect(screen.getByText("Dashboard outlet")).toBeInTheDocument();
    expect(screen.getByText("Root Admin")).toBeInTheDocument();
    expect(screen.getByText("admin@liberasen.com")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Dashboard/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Security Logs/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Back to site/ })).toHaveAttribute("href", "/");
  });

  it("renders all nav items", () => {
    renderLayout();
    for (const label of [
      "Users",
      "Hotels",
      "Orders & Payments",
      "Travel Agents",
      "Notifications",
      "Analytics",
    ]) {
      expect(screen.getByRole("link", { name: new RegExp(label) })).toBeInTheDocument();
    }
  });

  it("logout calls auth logout and navigates home", () => {
    renderLayout();
    fireEvent.click(screen.getByRole("button", { name: "Log out" }));
    expect(logoutMock).toHaveBeenCalled();
    expect(screen.getByText("Home page")).toBeInTheDocument();
  });

  it("burger toggles sidebar overlay and closes it", () => {
    renderLayout();
    const burger = screen.getByRole("button", { name: "Toggle menu" });
    expect(document.querySelector(".admin__overlay")).toBeNull();
    fireEvent.click(burger);
    const overlay = document.querySelector(".admin__overlay");
    expect(overlay).not.toBeNull();
    fireEvent.click(overlay!);
    expect(document.querySelector(".admin__overlay")).toBeNull();
  });

  it("search shows loading then results and navigates on select", async () => {
    getAllUsersMock.mockResolvedValue([
      {
        id: 7,
        firstName: "Jane",
        lastName: "Doe",
        email: "jane.grand@example.com",
        phone: null,
        role: "USER",
        enabled: true,
        createdAt: null,
        updatedAt: null,
        travelAgentId: null,
      },
    ]);
    searchHotelsMock.mockResolvedValue({
      content: [{ id: "h1", score: 1, fields: { name: "Grand Hotel", city: "Paris", country: "FR" } }],
    } as never);

    renderLayout(["/admin/users"]);
    const input = screen.getByPlaceholderText("Search users, hotels…");
    fireEvent.change(input, { target: { value: "grand" } });
    fireEvent.focus(input);

    await waitFor(() => expect(screen.getByText("Grand Hotel")).toBeInTheDocument(), {
      timeout: 2000,
    });
    expect(screen.getByText("Jane Doe")).toBeInTheDocument();

    fireEvent.click(screen.getByText("Jane Doe"));
    await waitFor(() =>
      expect(getAllUsersMock).toHaveBeenCalled(),
    );
    expect(input).toHaveValue("");
    expect(screen.queryByText("Jane Doe")).not.toBeInTheDocument();
  });

  it("search shows empty state when no matches", async () => {
    renderLayout();
    const input = screen.getByPlaceholderText("Search users, hotels…");
    fireEvent.change(input, { target: { value: "zzzz" } });
    await waitFor(
      () => expect(screen.getByText(/No results for/)).toBeInTheDocument(),
      { timeout: 2000 },
    );
  });

  it("ignores queries shorter than 2 chars", async () => {
    renderLayout();
    const input = screen.getByPlaceholderText("Search users, hotels…");
    fireEvent.change(input, { target: { value: "a" } });
    fireEvent.focus(input);
    await new Promise((r) => setTimeout(r, 400));
    expect(getAllUsersMock).not.toHaveBeenCalled();
    expect(searchHotelsMock).not.toHaveBeenCalled();
  });
});
