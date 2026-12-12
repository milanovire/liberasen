import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { AdminUsersPage } from "./UsersPage";
import { userApiClient } from "../../../../entities/user/api/userApi";
import type { AdminUser } from "../../../../entities/user/model/types";

const authState = vi.hoisted(() => ({
  user: {
    id: 1,
    email: "admin@liberasen.com",
    firstName: "Root",
    lastName: "Admin",
    role: "ADMIN" as const,
    travelAgentId: null,
  },
}));

vi.mock("../../../../features/auth/model/AuthContext", () => ({
  useAuth: () => ({ user: authState.user, logout: vi.fn() }),
}));

vi.mock("../../../../entities/user/api/userApi", () => ({
  userApiClient: {
    getAllUsers: vi.fn(),
    createStaffAccount: vi.fn(),
    deleteUser: vi.fn(),
  },
}));

const getAllUsersMock = vi.mocked(userApiClient.getAllUsers);
const createStaffMock = vi.mocked(userApiClient.createStaffAccount);
const deleteUserMock = vi.mocked(userApiClient.deleteUser);

const mkUser = (over: Partial<AdminUser>): AdminUser => ({
  id: 1,
  firstName: "John",
  lastName: "Doe",
  email: "john@example.com",
  phone: null,
  role: "USER",
  enabled: true,
  createdAt: "2024-01-01T00:00:00Z",
  updatedAt: null,
  travelAgentId: null,
  ...over,
});

const users: AdminUser[] = [
  mkUser({ id: 1, firstName: "John", lastName: "Doe", email: "john@example.com", role: "USER" }),
  mkUser({
    id: 2,
    firstName: "Jane",
    lastName: "Smith",
    email: "jane@liberasen.com",
    role: "MANAGER",
    enabled: false,
    travelAgentId: 5,
  }),
  mkUser({ id: 3, firstName: "Bob", lastName: "Agent", email: "bob@example.com", role: "TRAVEL_AGENT", travelAgentId: 9 }),
];

const renderPage = (initial = "/admin/users") =>
  render(
    <MemoryRouter initialEntries={[initial]}>
      <AdminUsersPage />
    </MemoryRouter>,
  );

describe("AdminUsersPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getAllUsersMock.mockResolvedValue(users);
    createStaffMock.mockResolvedValue(mkUser({ id: 99 }));
    deleteUserMock.mockResolvedValue(undefined as never);
  });

  it("loads and renders users table", async () => {
    renderPage();
    expect(screen.getByText("Loading users…")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("john@example.com")).toBeInTheDocument());
    expect(screen.getByText("jane@liberasen.com")).toBeInTheDocument();
    expect(screen.getByText("3 of 3 users")).toBeInTheDocument();
  });

  it("shows error state with retry", async () => {
    getAllUsersMock.mockRejectedValueOnce(new Error("network fail"));
    renderPage();
    await waitFor(() => expect(screen.getByText("Something went wrong")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => expect(screen.getByText("john@example.com")).toBeInTheDocument());
  });

  it("filters by search text", async () => {
    renderPage();
    await waitFor(() => screen.getByText("john@example.com"));
    fireEvent.change(screen.getByPlaceholderText("Search by name, email or phone…"), {
      target: { value: "jane" },
    });
    expect(screen.queryByText("john@example.com")).not.toBeInTheDocument();
    expect(screen.getByText("jane@liberasen.com")).toBeInTheDocument();
    expect(screen.getByText("1 of 3 users")).toBeInTheDocument();
  });

  it("filters by role and status", async () => {
    renderPage();
    await waitFor(() => screen.getByText("john@example.com"));

    fireEvent.change(screen.getByLabelText("Role"), { target: { value: "TRAVEL_AGENT" } });
    expect(screen.queryByText("john@example.com")).not.toBeInTheDocument();
    expect(screen.getByText("bob@example.com")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Role"), { target: { value: "ALL" } });
    fireEvent.change(screen.getByLabelText("Status"), { target: { value: "DISABLED" } });
    expect(screen.queryByText("john@example.com")).not.toBeInTheDocument();
    expect(screen.getByText("jane@liberasen.com")).toBeInTheDocument();
  });

  it("deletes a staff user after confirmation", async () => {
    renderPage();
    await waitFor(() => screen.getByText("jane@liberasen.com"));

    const row = screen.getByText("jane@liberasen.com").closest("tr")!;
    fireEvent.click(within(row).getByRole("button", { name: "Remove" }));

    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(/Permanently remove/)).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Yes, remove" }));

    await waitFor(() => expect(deleteUserMock).toHaveBeenCalledWith(2));
    await waitFor(() => expect(getAllUsersMock).toHaveBeenCalledTimes(2));
  });

  it("does not show Remove for non-staff users", async () => {
    renderPage();
    await waitFor(() => screen.getByText("john@example.com"));
    const row = screen.getByText("john@example.com").closest("tr")!;
    expect(within(row).queryByRole("button", { name: "Remove" })).toBeNull();
  });

  it("creates a staff account via modal", async () => {
    renderPage();
    await waitFor(() => screen.getByText("john@example.com"));

    fireEvent.click(screen.getByRole("button", { name: "+ Add staff member" }));
    const dialog = await screen.findByRole("dialog");

    fireEvent.change(within(dialog).getByLabelText(/First name/), { target: { value: "New" } });
    fireEvent.change(within(dialog).getByLabelText(/Last name/), { target: { value: "Staff" } });
    fireEvent.change(within(dialog).getByLabelText(/Email \*/), { target: { value: "staff@liberasen.com" } });
    fireEvent.change(within(dialog).getByLabelText(/Password \*/), { target: { value: "secret1" } });

    fireEvent.click(within(dialog).getByRole("button", { name: "Create staff account" }));
    await waitFor(() =>
      expect(createStaffMock).toHaveBeenCalledWith(
        expect.objectContaining({ email: "staff@liberasen.com", role: "MANAGER" }),
      ),
    );
  });

  it("keeps submit disabled until form is valid", async () => {
    renderPage();
    await waitFor(() => screen.getByText("john@example.com"));
    fireEvent.click(screen.getByRole("button", { name: "+ Add staff member" }));
    const dialog = await screen.findByRole("dialog");
    const submit = within(dialog).getByRole("button", { name: "Create staff account" });
    expect(submit).toBeDisabled();
  });
});
