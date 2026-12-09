import { createClient as createServiceClient } from "@supabase/supabase-js";
import type { User } from "@supabase/supabase-js";

import { createClient } from "@/lib/supabase/server";
import {
  ForbiddenError,
  UnauthorizedError,
  getCurrentAccount,
  type AccountContext,
} from "./account";
import { isPlatformAdminUser } from "./platform-admin";

export interface PlatformAdminContext extends AccountContext {
  user: User;
}

const CLOUDFLARE_CONTEXT_SYMBOL = Symbol.for("__cloudflare-context__");

function readServerEnv(name: string): string | undefined {
  const fromProcess = process.env[name]?.trim();
  if (fromProcess) return fromProcess;

  const cfContext = (
    globalThis as Record<
      symbol,
      { env?: Record<string, unknown> } | undefined
    >
  )[CLOUDFLARE_CONTEXT_SYMBOL];
  const fromCfEnv = cfContext?.env?.[name];
  if (typeof fromCfEnv === "string") {
    const trimmed = fromCfEnv.trim();
    if (trimmed) return trimmed;
  }

  return undefined;
}

/**
 * Service-role Supabase client for server-only platform admin operations.
 */
export function createPlatformAdminServiceClient() {
  const supabaseUrl = readServerEnv("NEXT_PUBLIC_SUPABASE_URL");
  const serviceRoleKey = readServerEnv("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !serviceRoleKey) {
    const missing: string[] = [];
    if (!supabaseUrl) missing.push("NEXT_PUBLIC_SUPABASE_URL");
    if (!serviceRoleKey) missing.push("SUPABASE_SERVICE_ROLE_KEY");
    console.error(
      "[platform-admin-server] Missing runtime environment variable(s):",
      missing.join(", "),
    );
    throw new Error(
      `Missing required server environment variable(s): ${missing.join(", ")}`,
    );
  }

  return createServiceClient(supabaseUrl, serviceRoleKey);
}

/**
 * Enforce platform administrator authorization server-side.
 *
 * Verifies:
 *   1. Valid authenticated Supabase session (`getUser()`).
 *   2. Immutable `app_metadata.role === 'admin'` (only assignable via service role).
 *   3. Matching `profiles.role === 'admin'` and valid account context.
 */
export async function requirePlatformAdmin(): Promise<PlatformAdminContext> {
  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new UnauthorizedError();
  }

  if (!isPlatformAdminUser(user)) {
    throw new ForbiddenError("Administrator access required.");
  }

  const { data: profileRow, error: profileErr } = await supabase
    .from("profiles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (profileErr || profileRow?.role !== "admin") {
    throw new ForbiddenError("Administrator role verification failed.");
  }

  const accountCtx = await getCurrentAccount();

  return {
    ...accountCtx,
    user,
  };
}
