import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ForbiddenError, UnauthorizedError } from "@/lib/auth/account";

const mockRequirePlatformAdmin = vi.fn();

vi.mock("@/lib/auth/platform-admin-server", () => ({
  requirePlatformAdmin: () => mockRequirePlatformAdmin(),
  createPlatformAdminServiceClient: () => ({
    from: (table: string) => {
      if (table === "contacts") {
        return {
          select: () => ({
            order: () => ({
              limit: async () => ({
                data: [
                  {
                    id: "secret-contact-uuid",
                    account_id: "secret-account-uuid",
                    name: "Jane Doe",
                    phone: "+15550001111",
                    email: "jane@example.com",
                    company: "Acme",
                    created_at: "2026-12-01T00:00:00Z",
                  },
                ],
                error: null,
              }),
            }),
          }),
        };
      }
      if (table === "accounts") {
        return {
          select: async () => ({
            data: [{ id: "secret-account-uuid", name: "Acme", default_currency: "USD" }],
            error: null,
          }),
        };
      }
      if (table === "deals") {
        return {
          select: () => ({
            order: () => ({
              limit: async () => ({ data: [], error: null }),
            }),
          }),
        };
      }
      if (table === "pipeline_stages") {
        return {
          select: () => ({
            order: async () => ({ data: [], error: null }),
          }),
        };
      }
      if (table === "conversations" || table === "messages") {
        return {
          select: async () => ({ count: 0, error: null }),
        };
      }
      return {
        select: async () => ({ data: [], error: null }),
      };
    },
  }),
}));

const { GET } = await import("./route");

beforeEach(() => {
  mockRequirePlatformAdmin.mockReset();
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("/api/admin/overview authorization and ID redaction", () => {
  it("returns 401 when unauthenticated", async () => {
    mockRequirePlatformAdmin.mockRejectedValue(new UnauthorizedError());
    const res = await GET();
    expect(res.status).toBe(401);
  });

  it("returns 403 when a non-admin customer calls GET", async () => {
    mockRequirePlatformAdmin.mockRejectedValue(
      new ForbiddenError("Administrator access required."),
    );
    const res = await GET();
    expect(res.status).toBe(403);
  });

  it("omits customer and account IDs from the admin overview payload", async () => {
    mockRequirePlatformAdmin.mockResolvedValue({
      user: { id: "admin-1", app_metadata: { role: "admin" } },
      userId: "admin-1",
      accountId: "acct-1",
      role: "owner",
      account: { id: "acct-1", name: "Admin" },
    });

    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.summary.totalCustomers).toBe(1);
    expect(body.customers[0].name).toBe("Jane Doe");
    expect(JSON.stringify(body)).not.toContain("secret-contact-uuid");
    expect(JSON.stringify(body)).not.toContain("secret-account-uuid");
  });
});
