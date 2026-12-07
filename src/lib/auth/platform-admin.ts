/**
 * Pure platform-admin predicate shared across middleware, server routes,
 * and client UI gating.
 *
 * Authorization relies strictly on Supabase Auth's `app_metadata.role`
 * (only writable server-side with the service-role key, never by clients)
 * — never on client-writable `user_metadata` or hardcoded email strings.
 */

export interface PlatformAdminUserShape {
  app_metadata?: Record<string, unknown> | null;
}

export function isPlatformAdminUser(
  user: PlatformAdminUserShape | null | undefined,
): boolean {
  return user?.app_metadata?.role === "admin";
}
