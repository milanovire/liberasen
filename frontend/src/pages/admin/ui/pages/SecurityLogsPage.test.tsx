import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { AdminSecurityLogsPage } from "./SecurityLogsPage";
import { userApiClient } from "../../../../entities/user/api/userApi";
import type { AuditLog, AuditLogPage } from "../../../../entities/user/model/types";

vi.mock("../../../../entities/user/api/userApi", () => ({
  userApiClient: {
    getAuditLogs: vi.fn(),
  },
}));

const getAuditLogsMock = vi.mocked(userApiClient.getAuditLogs);

const mkLog = (over: Partial<AuditLog>): AuditLog => ({
  id: 1,
  actorId: 5,
  actorEmail: "admin@liberasen.com",
  actorRole: "ADMIN",
  action: "LOGIN_SUCCESS",
  targetType: null,
  targetId: null,
  details: "Logged in",
  createdAt: "2024-05-01T10:00:00Z",
  ...over,
});

const page = (content: AuditLog[], over: Partial<AuditLogPage> = {}): AuditLogPage => ({
  content,
  totalElements: content.length,
  totalPages: 1,
  number: 0,
  size: 50,
  ...over,
});

const logs = [
  mkLog({ id: 1, action: "LOGIN_SUCCESS", actorRole: "ADMIN" }),
  mkLog({ id: 2, action: "LOGIN_FAILED", actorRole: "USER", actorEmail: "hacker@x.com", targetType: "USER", targetId: "9", details: null }),
  mkLog({ id: 3, action: "USER_DELETED", actorRole: "SUPERUSER", actorEmail: null, actorId: null }),
];

describe("AdminSecurityLogsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getAuditLogsMock.mockResolvedValue(page(logs));
  });

  it("loads audit logs and renders table", async () => {
    render(<AdminSecurityLogsPage />);
    expect(screen.getByText("Loading audit logs…")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("admin@liberasen.com")).toBeInTheDocument());
    expect(screen.getAllByText("LOGIN_SUCCESS").length).toBeGreaterThan(0);
    expect(screen.getAllByText("USER_DELETED").length).toBeGreaterThan(0);
    expect(screen.getByText("3 entries — page 1 of 1")).toBeInTheDocument();
  });

  it("shows error and retries", async () => {
    getAuditLogsMock.mockRejectedValueOnce(new Error("logs fail"));
    render(<AdminSecurityLogsPage />);
    await waitFor(() => expect(screen.getByText("Something went wrong")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => expect(screen.getByText("admin@liberasen.com")).toBeInTheDocument());
  });

  it("passes action filter to API", async () => {
    render(<AdminSecurityLogsPage />);
    await waitFor(() => screen.getByText("admin@liberasen.com"));
    fireEvent.change(screen.getByLabelText("Action"), { target: { value: "LOGIN_FAILED" } });
    await waitFor(() =>
      expect(getAuditLogsMock).toHaveBeenCalledWith(
        expect.objectContaining({ action: "LOGIN_FAILED", page: 0, size: 50 }),
      ),
    );
  });

  it("debounces search into actorEmail param", async () => {
    render(<AdminSecurityLogsPage />);
    await waitFor(() => screen.getByText("admin@liberasen.com"));
    fireEvent.change(screen.getByPlaceholderText("Filter by actor email…"), {
      target: { value: "hacker@x.com" },
    });
    await waitFor(
      () =>
        expect(getAuditLogsMock).toHaveBeenCalledWith(
          expect.objectContaining({ actorEmail: "hacker@x.com" }),
        ),
      { timeout: 2000 },
    );
  });

  it("navigates pages", async () => {
    getAuditLogsMock.mockImplementation((params) =>
      Promise.resolve(
        page(logs, {
          totalPages: 3,
          number: params?.page ?? 0,
          totalElements: 120,
        }),
      ),
    );
    render(<AdminSecurityLogsPage />);
    await waitFor(() => expect(screen.getByText(/120 entries/)).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "Next →" }));
    await waitFor(() =>
      expect(getAuditLogsMock).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1 })),
    );
    await waitFor(() => expect(screen.getByText(/page 2 of 3/)).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "← Previous" }));
    await waitFor(() =>
      expect(getAuditLogsMock).toHaveBeenLastCalledWith(expect.objectContaining({ page: 0 })),
    );
  });
});
