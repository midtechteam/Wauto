"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { UsersRound } from "lucide-react";
import { BrandLogo } from "@/components/brand/brand-logo";

// `useSearchParams` opts the component out of static prerendering
// unless it sits under a Suspense boundary. We split the form into
// a child component so the outer page can prerender the chrome
// (background, card frame) while the form hydrates with the query
// string on the client.
export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginPageInner />
    </Suspense>
  );
}

function LoginPageInner() {
  const searchParams = useSearchParams();
  // Forwarded from `/join/<token>` when the visitor already has an
  // account. After a successful sign-in we send them to the join
  // page to accept rather than to /dashboard.
  const inviteToken = searchParams.get("invite");
  const t = useTranslations("LoginPage");
  // Set by /auth/callback when an emailed link (confirmation, password
  // reset) could not be turned into a session — see src/lib/auth/callback.ts.
  const linkError = searchParams.get("error");
  const linkErrorMessage =
    linkError === "link_expired"
      ? t("linkExpired")
      : linkError === "link_invalid"
        ? t("linkInvalid")
        : null;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    // Full-page navigation (not router.push) so the browser issues a
    // fresh top-level request that carries the just-written Supabase
    // auth cookies to the middleware gating /dashboard and /admin.
    const isPlatformAdmin = data.user?.app_metadata?.role === "admin";
    const destination = inviteToken
      ? `/join/${encodeURIComponent(inviteToken)}`
      : isPlatformAdmin
        ? "/admin"
        : "/dashboard";
    window.location.href = destination;
  };

  const inputClassName =
    "h-11 w-full rounded-xl border border-[#D5C9EE] bg-[#FAF8FF] px-3.5 text-sm text-[#171026] shadow-2xs transition-colors [color-scheme:light] placeholder:text-[#7C6F99] hover:border-[#7C04FB]/55 focus-visible:border-[#7C04FB] focus-visible:bg-white focus-visible:ring-4 focus-visible:ring-[#7C04FB]/15 active:border-[#7C04FB] [&:-webkit-autofill]:shadow-[inset_0_0_0_1000px_#FAF8FF] [&:-webkit-autofill]:[-webkit-text-fill-color:#171026] dark:border-[#3A2B5E] dark:bg-[#1E1436] dark:text-[#F8F6FC] dark:[color-scheme:dark] dark:placeholder:text-[#9689B8] dark:hover:border-[#963EFF]/65 dark:focus-visible:border-[#963EFF] dark:focus-visible:bg-[#231740] dark:focus-visible:ring-[#963EFF]/25 dark:[&:-webkit-autofill]:shadow-[inset_0_0_0_1000px_#1E1436] dark:[&:-webkit-autofill]:[-webkit-text-fill-color:#F8F6FC]";

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F5F0FF] bg-[radial-gradient(ellipse_at_top,rgba(124,4,251,0.14),transparent_60%)] px-4 py-8 sm:px-6 dark:bg-[#0C0717] dark:bg-[radial-gradient(ellipse_at_top,rgba(140,41,255,0.22),transparent_60%)]">
      <Card className="w-full max-w-[420px] rounded-2xl border border-[#7C04FB]/15 bg-white py-6 shadow-[0_14px_40px_-12px_rgba(124,4,251,0.18),0_2px_8px_-2px_rgba(23,16,38,0.06)] dark:border-[#8C29FF]/25 dark:bg-[#150E26] dark:shadow-[0_18px_48px_-12px_rgba(0,0,0,0.65)]">
        <CardHeader className="items-center px-6 pb-2 text-center sm:px-7">
          {inviteToken ? (
            <div className="mb-3 flex items-center gap-2.5">
              <BrandLogo size="lg" className="ring-2 ring-[#7C04FB]/20" />
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#7C04FB]/10 ring-1 ring-[#7C04FB]/25 dark:bg-[#8C29FF]/15 dark:ring-[#8C29FF]/30">
                <UsersRound className="h-5 w-5 text-[#7C04FB] dark:text-[#B370FF]" />
              </div>
            </div>
          ) : (
            <div className="mb-3">
              <BrandLogo size="lg" className="ring-2 ring-[#7C04FB]/20" />
            </div>
          )}
          <CardTitle className="text-2xl font-bold tracking-tight text-[#171026] dark:text-[#F8F6FC]">
            {inviteToken ? t('titleAccept') : t('titleWelcome')}
          </CardTitle>
          <CardDescription className="mt-1 text-sm text-[#5B4E75] dark:text-[#B4A7D6]">
            {inviteToken
              ? t('descAccept')
              : t('descWelcome')}
          </CardDescription>
        </CardHeader>
        <CardContent className="px-6 pt-2 sm:px-7">
          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            {linkErrorMessage && !error && (
              <div className="rounded-xl border border-amber-500/35 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
                {linkErrorMessage}
              </div>
            )}
            {error && (
              <div className="rounded-xl border border-red-500/35 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-400">
                {error}
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="email" className="text-sm font-medium text-[#2A1E44] dark:text-[#E8E1FA]">
                {t('emailLabel')}
              </Label>
              <Input
                id="email"
                type="email"
                placeholder={t('emailPlaceholder')}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className={inputClassName}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="password" className="text-sm font-medium text-[#2A1E44] dark:text-[#E8E1FA]">
                {t('passwordLabel')}
              </Label>
              <Input
                id="password"
                type="password"
                placeholder={t('passwordPlaceholder')}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className={inputClassName}
              />
              {/* Below the input so Tab goes email -> password -> link. */}
              <Link
                href="/forgot-password"
                className="mt-0.5 self-end text-sm font-semibold text-[#7C04FB] underline-offset-4 hover:text-[#5F02C4] hover:underline dark:text-[#B370FF] dark:hover:text-[#C896FF]"
              >
                {t('forgotPassword')}
              </Link>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="mt-1 h-11 w-full rounded-xl bg-gradient-to-r from-[#7C04FB] to-[#6502D1] font-semibold text-white shadow-[0_6px_20px_-4px_rgba(124,4,251,0.5)] transition-all hover:from-[#891BFF] hover:to-[#6E05E0] hover:shadow-[0_8px_24px_-4px_rgba(124,4,251,0.6)] active:scale-[0.99] focus-visible:ring-4 focus-visible:ring-[#7C04FB]/30 disabled:opacity-50"
            >
              {loading ? t('signingIn') : t('signIn')}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-[#5B4E75] dark:text-[#B4A7D6]">
            {t('noAccount')}{" "}
            <Link
              href={
                inviteToken
                  ? `/signup?invite=${encodeURIComponent(inviteToken)}`
                  : "/signup"
              }
              className="font-semibold text-[#7C04FB] underline-offset-4 hover:text-[#5F02C4] hover:underline dark:text-[#B370FF] dark:hover:text-[#C896FF]"
            >
              {t('createAccount')}
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
