import { describe, expect, it, vi, beforeEach } from "vitest";
import { createApiClient, readStoredAuth, writeStoredAuth } from "./http";
import { AUTH_STORAGE_KEY } from "../config/env";
import type { StoredAuth } from "./types";

const axiosMocks = vi.hoisted(() => ({
  create: vi.fn(),
  post: vi.fn(),
}));

vi.mock("axios", () => ({
  default: {
    create: axiosMocks.create,
    post: axiosMocks.post,
  },
}));

const storedAuth: StoredAuth = {
  accessToken: "token-1",
  refreshToken: "refresh-1",
  user: {
    id: 1,
    email: "a@b.com",
    firstName: "A",
    lastName: "B",
    role: "USER",
    travelAgentId: null,
  },
};

describe("stored auth helpers", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("write/read roundtrip and removal", () => {
    writeStoredAuth(storedAuth);
    expect(readStoredAuth()).toEqual(storedAuth);
    writeStoredAuth(null);
    expect(readStoredAuth()).toBeNull();
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull();
  });

  it("returns null for missing or corrupt data", () => {
    expect(readStoredAuth()).toBeNull();
    localStorage.setItem(AUTH_STORAGE_KEY, "{bad json");
    expect(readStoredAuth()).toBeNull();
  });
});

describe("createApiClient", () => {
  let requestHandler: (config: any) => any;
  let responseErrorHandler: (error: any) => Promise<any>;
  let fakeClient: any;

  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    fakeClient = {
      interceptors: {
        request: { use: vi.fn((fn: any) => (requestHandler = fn)) },
        response: { use: vi.fn((_ok: any, err: any) => (responseErrorHandler = err)) },
      },
      request: vi.fn().mockResolvedValue({ data: "retried" }),
    };
    axiosMocks.create.mockReturnValue(fakeClient);
  });

  const makeError = (status?: number, data?: any, message = "err") => ({
    response: status ? { status, data } : undefined,
    message,
    config: { url: "/x" },
  });

  it("attaches Authorization header when token exists", () => {
    createApiClient("http://api");
    writeStoredAuth(storedAuth);
    const config = { headers: {} as Record<string, string> };
    const result = requestHandler(config);
    expect(result.headers.Authorization).toBe("Bearer token-1");
  });

  it("omits Authorization when no token", () => {
    createApiClient("http://api");
    const config = { headers: {} as Record<string, string> };
    const result = requestHandler(config);
    expect(result.headers.Authorization).toBeUndefined();
  });

  it("rejects non-401 errors with server message", async () => {
    createApiClient("http://api");
    await expect(responseErrorHandler(makeError(500, { message: "server msg" }))).rejects.toThrow(
      "server msg",
    );
    await expect(responseErrorHandler(makeError(400, { error: "bad req" }))).rejects.toThrow(
      "bad req",
    );
    await expect(responseErrorHandler(makeError(undefined, undefined, "net down"))).rejects.toThrow(
      "net down",
    );
    await expect(responseErrorHandler(makeError(418, {}))).rejects.toThrow("err");
  });

  it("refreshes token and retries on 401", async () => {
    createApiClient("http://api");
    writeStoredAuth(storedAuth);
    axiosMocks.post.mockResolvedValueOnce({
      data: {
        accessToken: "new-token",
        refreshToken: "new-refresh",
        userId: 1,
        email: "a@b.com",
        firstName: "A",
        lastName: "B",
        role: "USER",
      },
    });
    const result = await responseErrorHandler(makeError(401, {}, "unauthorized"));
    expect(result).toEqual({ data: "retried" });
    expect(axiosMocks.post).toHaveBeenCalledWith(
      expect.stringContaining("/api/auth/refresh"),
      "refresh-1",
      expect.anything(),
    );
    expect(readStoredAuth()?.accessToken).toBe("new-token");
    expect(fakeClient.request).toHaveBeenCalledWith(expect.objectContaining({ url: "/x" }));
  });

  it("clears auth and dispatches event when refresh fails", async () => {
    createApiClient("http://api");
    writeStoredAuth(storedAuth);
    axiosMocks.post.mockRejectedValueOnce(new Error("refresh failed"));
    const events: string[] = [];
    window.addEventListener("liberasen:unauthorized", () => events.push("unauth"));
    await expect(responseErrorHandler(makeError(401, undefined, "unauthorized"))).rejects.toThrow("unauthorized");
    expect(readStoredAuth()).toBeNull();
    expect(events).toContain("unauth");
  });

  it("clears auth when already retried (no refresh token)", async () => {
    createApiClient("http://api");
    const events: string[] = [];
    window.addEventListener("liberasen:unauthorized", () => events.push("unauth"));
    await expect(responseErrorHandler(makeError(401, undefined, "unauthorized"))).rejects.toThrow("unauthorized");
    expect(events).toContain("unauth");
  });
});
