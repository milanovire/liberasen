import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, act, waitFor } from "@testing-library/react";
import { AuthProvider, useAuth } from "./AuthContext";
import { authApi, userApiClient } from "../../../entities/user/api/userApi";
import { writeStoredAuth, readStoredAuth } from "../../../shared/api/http";
import type { StoredAuth } from "../../../shared/api/types";
import type { AuthResponse } from "../../../entities/user/model/types";

vi.mock("../../../entities/user/api/userApi", () => ({
  authApi: { login: vi.fn(), register: vi.fn() },
  userApiClient: { getProfile: vi.fn() },
}));

const loginMock = vi.mocked(authApi.login);
const registerMock = vi.mocked(authApi.register);
const getProfileMock = vi.mocked(userApiClient.getProfile);

const authResponse: AuthResponse = {
  accessToken: "at",
  refreshToken: "rt",
  userId: 5,
  email: "u@x.com",
  firstName: "U",
  lastName: "Ser",
  role: "USER",
  travelAgentId: null,
} as AuthResponse;

const profile = {
  id: 5,
  email: "u@x.com",
  firstName: "U",
  lastName: "Ser",
  role: "USER" as const,
  travelAgentId: null,
};

const stored: StoredAuth = {
  accessToken: "at",
  refreshToken: "rt",
  user: { id: 5, email: "u@x.com", firstName: "U", lastName: "Ser", role: "USER", travelAgentId: null },
};

const Probe = () => {
  const { user, isAuthenticated, isLoading, login, register, logout, refreshProfile } = useAuth();
  return (
    <div>
      <span data-testid="auth">{String(isAuthenticated)}</span>
      <span data-testid="user">{user ? `${user.firstName} ${user.lastName} ${user.role}` : "none"}</span>
      <span data-testid="loading">{String(isLoading)}</span>
      <button onClick={() => void login({ email: "u@x.com", password: "pw" } as never).catch(() => {})}>login</button>
      <button onClick={() => void register({} as never).catch(() => {})}>register</button>
      <button onClick={logout}>logout</button>
      <button onClick={() => void refreshProfile()}>refresh</button>
    </div>
  );
};

const renderProvider = () =>
  render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  );

describe("AuthProvider", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    getProfileMock.mockResolvedValue(profile as never);
    loginMock.mockResolvedValue(authResponse);
    registerMock.mockResolvedValue(authResponse);
  });

  it("starts unauthenticated without stored auth", () => {
    renderProvider();
    expect(screen.getByTestId("auth")).toHaveTextContent("false");
    expect(screen.getByTestId("user")).toHaveTextContent("none");
    expect(getProfileMock).not.toHaveBeenCalled();
  });

  it("restores session from stored auth and refreshes profile", async () => {
    writeStoredAuth(stored);
    renderProvider();
    await waitFor(() => expect(getProfileMock).toHaveBeenCalled());
    expect(screen.getByTestId("auth")).toHaveTextContent("true");
    await waitFor(() =>
      expect(screen.getByTestId("user")).toHaveTextContent("U Ser USER"),
    );
  });

  it("login persists auth and loads profile", async () => {
    renderProvider();
    await act(async () => {
      screen.getByText("login").click();
    });
    await waitFor(() => expect(readStoredAuth()?.accessToken).toBe("at"));
    expect(loginMock).toHaveBeenCalledWith({ email: "u@x.com", password: "pw" });
    expect(screen.getByTestId("auth")).toHaveTextContent("true");
    expect(screen.getByTestId("user")).toHaveTextContent("U Ser USER");
  });

  it("login propagates errors and resets loading", async () => {
    loginMock.mockRejectedValueOnce(new Error("bad creds"));
    renderProvider();
    await act(async () => {
      screen.getByText("login").click();
    });
    expect(screen.getByTestId("auth")).toHaveTextContent("false");
    expect(screen.getByTestId("loading")).toHaveTextContent("false");
  });

  it("register persists auth", async () => {
    renderProvider();
    await act(async () => {
      screen.getByText("register").click();
    });
    await waitFor(() => expect(readStoredAuth()?.user.id).toBe(5));
    expect(registerMock).toHaveBeenCalled();
  });

  it("logout clears stored auth", async () => {
    writeStoredAuth(stored);
    renderProvider();
    await waitFor(() => expect(screen.getByTestId("auth")).toHaveTextContent("true"));
    act(() => screen.getByText("logout").click());
    expect(screen.getByTestId("auth")).toHaveTextContent("false");
    expect(readStoredAuth()).toBeNull();
  });

  it("refreshProfile tolerates errors", async () => {
    getProfileMock.mockRejectedValue(new Error("down"));
    renderProvider();
    await act(async () => {
      screen.getByText("refresh").click();
    });
    expect(screen.getByTestId("auth")).toHaveTextContent("false");
  });

  it("liberasen:unauthorized event logs out", async () => {
    writeStoredAuth(stored);
    renderProvider();
    await waitFor(() => expect(screen.getByTestId("auth")).toHaveTextContent("true"));
    act(() => {
      window.dispatchEvent(new CustomEvent("liberasen:unauthorized"));
    });
    expect(screen.getByTestId("auth")).toHaveTextContent("false");
  });
});

describe("useAuth outside provider", () => {
  it("throws", () => {
    const Bad = () => {
      useAuth();
      return null;
    };
    expect(() => render(<Bad />)).toThrow("useAuth must be used within AuthProvider");
  });
});
