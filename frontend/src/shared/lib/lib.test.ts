import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import {
  formatPrice,
  formatDate,
  formatDateTime,
  toLocalDateTimeInput,
  toApiDateTime,
} from "./format";
import { ApiError, errorMessage } from "./error";
import { parseStringArray } from "./json";
import { isValidPhone, PHONE_PATTERN } from "./phone";
import { avatarUrl } from "./avatar";
import { geocodeAddress } from "./geocode";

describe("formatPrice", () => {
  it("formats numbers and numeric strings", () => {
    expect(formatPrice(1234)).toBe("$1,234");
    expect(formatPrice("99.9")).toBe("$100");
    expect(formatPrice(10, "EUR")).toContain("10");
  });
  it("returns dash for invalid values", () => {
    expect(formatPrice(null)).toBe("—");
    expect(formatPrice(undefined)).toBe("—");
    expect(formatPrice("abc")).toBe("—");
  });
});

describe("formatDate / formatDateTime", () => {
  it("formats valid dates", () => {
    expect(formatDate("2024-03-05T10:00:00Z")).toContain("2024");
    expect(formatDateTime("2024-03-05T10:30:00Z")).toContain("2024");
  });
  it("returns dash for empty/invalid", () => {
    expect(formatDate(null)).toBe("—");
    expect(formatDate("")).toBe("—");
    expect(formatDate("not-a-date")).toBe("—");
    expect(formatDateTime(null)).toBe("—");
    expect(formatDateTime("bad")).toBe("—");
  });
});

describe("date input helpers", () => {
  it("toLocalDateTimeInput pads fields", () => {
    expect(toLocalDateTimeInput(new Date(2024, 0, 5, 9, 7))).toBe("2024-01-05T09:07");
  });
  it("toApiDateTime appends seconds", () => {
    expect(toApiDateTime("2024-01-05T09:07")).toBe("2024-01-05T09:07:00");
    expect(toApiDateTime("garbage")).toBe("garbage");
  });
});

describe("ApiError / errorMessage", () => {
  it("creates ApiError with status", () => {
    const e = new ApiError("nope", 404);
    expect(e.status).toBe(404);
    expect(e.name).toBe("ApiError");
  });
  it("errorMessage extracts Error message", () => {
    expect(errorMessage(new Error("boom"))).toBe("boom");
    expect(errorMessage("string error")).toBe("Something went wrong. Please try again.");
    expect(errorMessage(null)).toBe("Something went wrong. Please try again.");
  });
});

describe("parseStringArray", () => {
  it("parses JSON string arrays", () => {
    expect(parseStringArray('["a","b"]')).toEqual(["a", "b"]);
    expect(parseStringArray('["a",1,null]')).toEqual(["a"]);
  });
  it("returns [] for invalid input", () => {
    expect(parseStringArray(null)).toEqual([]);
    expect(parseStringArray("")).toEqual([]);
    expect(parseStringArray("not json")).toEqual([]);
    expect(parseStringArray('{"a":1}')).toEqual([]);
  });
});

describe("isValidPhone", () => {
  it("validates international format", () => {
    expect(isValidPhone("+15551234567")).toBe(true);
    expect(isValidPhone("  +123  ")).toBe(true);
    expect(isValidPhone("15551234567")).toBe(false);
    expect(isValidPhone("+")).toBe(false);
    expect(PHONE_PATTERN.test("+1234567890123456")).toBe(false);
  });
});

describe("avatarUrl", () => {
  it("builds url with optional cache key", () => {
    expect(avatarUrl(5)).toContain("/api/users/avatar/5");
    expect(avatarUrl(5, 99)).toContain("?v=99");
    expect(avatarUrl(null)).toBeNull();
    expect(avatarUrl(undefined)).toBeNull();
  });
});

describe("geocodeAddress", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns null for empty query", async () => {
    await expect(geocodeAddress("   ")).resolves.toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("returns geocoded point on success", async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => [{ lat: "48.85", lon: "2.35", display_name: "Paris, France" }],
    } as Response);
    const result = await geocodeAddress("Paris unique-1");
    expect(result).toEqual({ lat: 48.85, lon: 2.35, displayName: "Paris, France" });
  });

  it("returns null on http error / empty results / network failure", async () => {
    vi.mocked(fetch).mockResolvedValueOnce({ ok: false } as Response);
    await expect(geocodeAddress("fail-http-1")).resolves.toBeNull();

    vi.mocked(fetch).mockResolvedValueOnce({ ok: true, json: async () => [] } as Response);
    await expect(geocodeAddress("empty-1")).resolves.toBeNull();

    vi.mocked(fetch).mockRejectedValueOnce(new Error("net"));
    await expect(geocodeAddress("net-fail-1")).resolves.toBeNull();
  }, 10000);
});
