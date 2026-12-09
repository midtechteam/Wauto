import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mockCreateClient = vi.fn(() => ({ from: vi.fn() }));

vi.mock("@supabase/supabase-js", () => ({
  createClient: mockCreateClient,
}));

const { createPlatformAdminServiceClient } = await import(
  "./platform-admin-server"
);

const CLOUDFLARE_CONTEXT_SYMBOL = Symbol.for("__cloudflare-context__");
const originalUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const originalServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

beforeEach(() => {
  mockCreateClient.mockClear();
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  delete (globalThis as Record<symbol, unknown>)[CLOUDFLARE_CONTEXT_SYMBOL];
});

afterEach(() => {
  if (originalUrl === undefined) {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  } else {
    process.env.NEXT_PUBLIC_SUPABASE_URL = originalUrl;
  }
  if (originalServiceKey === undefined) {
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  } else {
    process.env.SUPABASE_SERVICE_ROLE_KEY = originalServiceKey;
  }
  delete (globalThis as Record<symbol, unknown>)[CLOUDFLARE_CONTEXT_SYMBOL];
  vi.restoreAllMocks();
});

describe("createPlatformAdminServiceClient", () => {
  it("uses trimmed process.env credentials when available", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "  https://example.supabase.co  ";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "  sb_secret_test  ";

    createPlatformAdminServiceClient();

    expect(mockCreateClient).toHaveBeenCalledWith(
      "https://example.supabase.co",
      "sb_secret_test",
    );
  });

  it("falls back to Cloudflare runtime context env when process.env lacks the secret", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    (globalThis as Record<symbol, unknown>)[CLOUDFLARE_CONTEXT_SYMBOL] = {
      env: {
        SUPABASE_SERVICE_ROLE_KEY: "sb_secret_from_cf",
      },
    };

    createPlatformAdminServiceClient();

    expect(mockCreateClient).toHaveBeenCalledWith(
      "https://example.supabase.co",
      "sb_secret_from_cf",
    );
  });

  it("throws an explicit error naming missing variables instead of an opaque failure", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";

    expect(() => createPlatformAdminServiceClient()).toThrow(
      "Missing required server environment variable(s): SUPABASE_SERVICE_ROLE_KEY",
    );
    expect(mockCreateClient).not.toHaveBeenCalled();
  });
});
