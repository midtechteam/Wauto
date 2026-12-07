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

/**
 * Service-role Supabase client for server-only platform admin operations.
 */
export function createPlatformAdminServiceClient() {
  return createServiceClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );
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
