import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ForbiddenError, UnauthorizedError } from "@/lib/auth/account";

const mockRequirePlatformAdmin = vi.fn();

vi.mock("@/lib/auth/platform-admin-server", () => ({
  requirePlatformAdmin: () => mockRequirePlatformAdmin(),
  createPlatformAdminServiceClient: () => ({
    auth: {
      admin: {
        updateUserById: vi.fn().mockResolvedValue({ error: null }),
      },
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          order: () => ({
            limit: async () => ({ data: [], error: null }),
          }),
          in: () => ({
            order: () => ({
              limit: async () => ({ data: [], error: null }),
            }),
          }),
        }),
      }),
      update: () => ({
        eq: () => Promise.resolve({ error: null }),
      }),
    }),
  }),
}));

const { GET, POST } = await import("./route");

beforeEach(() => {
  mockRequirePlatformAdmin.mockReset();
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("/api/admin/whatsapp-automation authorization", () => {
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

  it("returns 403 when a non-admin customer calls POST", async () => {
    mockRequirePlatformAdmin.mockRejectedValue(
      new ForbiddenError("Administrator access required."),
    );
    const req = new Request("http://localhost/api/admin/whatsapp-automation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "stop_all" }),
    });
    const res = await POST(req);
    expect(res.status).toBe(403);
  });

  it("returns 200 for verified platform admin GET", async () => {
    const emptyResult = Promise.resolve({ data: [], error: null });
    const maybeSingleResult = Promise.resolve({ data: null, error: null });
    mockRequirePlatformAdmin.mockResolvedValue({
      user: {
        id: "admin-1",
        app_metadata: { role: "admin", whatsapp_automation_enabled: true },
      },
      userId: "admin-1",
      accountId: "acct-1",
      role: "owner",
      account: { id: "acct-1", name: "Admin" },
      supabase: {
        from: () => ({
          select: () => ({
            eq: () => ({
              maybeSingle: () => maybeSingleResult,
              order: () => emptyResult,
            }),
          }),
        }),
      },
    });

    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.automationEnabled).toBe(true);
    expect(body.automations).toEqual([]);
  });
});
