"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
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
import { CheckCircle, UsersRound } from "lucide-react";
import { BrandLogo } from "@/components/brand/brand-logo";

// `useSearchParams` opts the component out of static prerendering
// unless wrapped in Suspense — same pattern as /login.
export default function SignupPage() {
  return (
    <Suspense fallback={null}>
      <SignupPageInner />
    </Suspense>
  );
}

function SignupPageInner() {
  const searchParams = useSearchParams();
  // When the user lands here from `/join/<token>` we carry the
  // invite token in the query so it survives the signup → email
  // verification → redirect round-trip. `emailRedirectTo` below
  // sends the verified user to /join/<token> so they land on the
  // redeem step instead of being dropped on /dashboard.
  const inviteToken = searchParams.get("invite");
  const t = useTranslations("SignupPage");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const supabase = createClient();

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError(t("passwordsMismatch"));
      return;
    }

    if (password.length < 6) {
      setError(t("passwordTooShort"));
      return;
    }

    setLoading(true);

    // Always name our own origin as the place the confirmation link
    // returns to. Previously this was left unset unless an invite was
    // involved, so Supabase fell back to its Site URL — which on a
    // freshly-created or self-hosted project is `http://localhost:3000`
    // (issue #595) — and even when the Site URL was right the link
    // landed on `/` with an unexchanged `?code=`, so the user had to
    // sign in again after verifying. /auth/callback exchanges the link
    // for a session and forwards to `next` (issue #592). Supabase still
    // has to allow this origin under Authentication → URL Configuration
    // → Redirect URLs; see docs/auth-emails.md.
    const next = inviteToken
      ? `/join/${encodeURIComponent(inviteToken)}`
      : "/dashboard";
    const emailRedirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
        },
        emailRedirectTo,
      },
    });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    setSuccess(true);
    setLoading(false);
  };

  const inputClassName =
    "h-11 w-full rounded-xl border border-[#D5C9EE] bg-[#FAF8FF] px-3.5 text-sm text-[#171026] shadow-2xs transition-colors [color-scheme:light] placeholder:text-[#7C6F99] hover:border-[#7C04FB]/55 focus-visible:border-[#7C04FB] focus-visible:bg-white focus-visible:ring-4 focus-visible:ring-[#7C04FB]/15 active:border-[#7C04FB] [&:-webkit-autofill]:shadow-[inset_0_0_0_1000px_#FAF8FF] [&:-webkit-autofill]:[-webkit-text-fill-color:#171026] dark:border-[#3A2B5E] dark:bg-[#1E1436] dark:text-[#F8F6FC] dark:[color-scheme:dark] dark:placeholder:text-[#9689B8] dark:hover:border-[#963EFF]/65 dark:focus-visible:border-[#963EFF] dark:focus-visible:bg-[#231740] dark:focus-visible:ring-[#963EFF]/25 dark:[&:-webkit-autofill]:shadow-[inset_0_0_0_1000px_#1E1436] dark:[&:-webkit-autofill]:[-webkit-text-fill-color:#F8F6FC]";

  if (success) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F0FF] bg-[radial-gradient(ellipse_at_top,rgba(124,4,251,0.14),transparent_60%)] px-4 py-8 sm:px-6 dark:bg-[#0C0717] dark:bg-[radial-gradient(ellipse_at_top,rgba(140,41,255,0.22),transparent_60%)]">
        <Card className="w-full max-w-[420px] rounded-2xl border border-[#7C04FB]/15 bg-white py-6 shadow-[0_14px_40px_-12px_rgba(124,4,251,0.18),0_2px_8px_-2px_rgba(23,16,38,0.06)] dark:border-[#8C29FF]/25 dark:bg-[#150E26] dark:shadow-[0_18px_48px_-12px_rgba(0,0,0,0.65)]">
          <CardHeader className="items-center px-6 pb-2 text-center sm:px-7">
            <div className="mb-3 flex items-center gap-2.5">
              <BrandLogo size="lg" className="ring-2 ring-[#7C04FB]/20" />
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#7C04FB]/10 ring-1 ring-[#7C04FB]/25 dark:bg-[#8C29FF]/15 dark:ring-[#8C29FF]/30">
                <CheckCircle className="h-5 w-5 text-[#7C04FB] dark:text-[#B370FF]" />
              </div>
            </div>
            <CardTitle className="text-2xl font-bold tracking-tight text-[#171026] dark:text-[#F8F6FC]">
              {t("checkEmailTitle")}
            </CardTitle>
            <CardDescription className="mt-1 text-sm text-[#5B4E75] dark:text-[#B4A7D6]">
              {t.rich("checkEmailDesc", {
                email,
                strong: (chunks) => (
                  <span className="font-medium text-[#171026] dark:text-[#F8F6FC]">{chunks}</span>
                ),
              })}
            </CardDescription>
          </CardHeader>
          <CardContent className="px-6 pt-3 sm:px-7">
            <Link
              href={
                inviteToken
                  ? `/login?invite=${encodeURIComponent(inviteToken)}`
                  : "/login"
              }
            >
              <Button
                variant="outline"
                className="h-11 w-full rounded-xl border-[#D5C9EE] bg-[#FAF8FF] font-semibold text-[#171026] hover:border-[#7C04FB]/45 hover:bg-[#F1E8FF] dark:border-[#3A2B5E] dark:bg-[#1E1436] dark:text-[#F8F6FC] dark:hover:border-[#963EFF]/60 dark:hover:bg-[#271B45]"
              >
                {t("backToSignIn")}
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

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
            {inviteToken ? t("titleJoin") : t("title")}
          </CardTitle>
          <CardDescription className="mt-1 text-sm text-[#5B4E75] dark:text-[#B4A7D6]">
            {inviteToken ? t("descJoin") : t("desc")}
          </CardDescription>
        </CardHeader>
        <CardContent className="px-6 pt-2 sm:px-7">
          <form onSubmit={handleSignup} className="flex flex-col gap-4">
            {error && (
              <div className="rounded-xl border border-red-500/35 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-400">
                {error}
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="fullName" className="text-sm font-medium text-[#2A1E44] dark:text-[#E8E1FA]">
                {t("fullNameLabel")}
              </Label>
              <Input
                id="fullName"
                type="text"
                placeholder={t("fullNamePlaceholder")}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className={inputClassName}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="email" className="text-sm font-medium text-[#2A1E44] dark:text-[#E8E1FA]">
                {t("emailLabel")}
              </Label>
              <Input
                id="email"
                type="email"
                placeholder={t("emailPlaceholder")}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className={inputClassName}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="password" className="text-sm font-medium text-[#2A1E44] dark:text-[#E8E1FA]">
                {t("passwordLabel")}
              </Label>
              <Input
                id="password"
                type="password"
                placeholder={t("passwordPlaceholder")}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className={inputClassName}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="confirmPassword" className="text-sm font-medium text-[#2A1E44] dark:text-[#E8E1FA]">
                {t("confirmPasswordLabel")}
              </Label>
              <Input
                id="confirmPassword"
                type="password"
                placeholder={t("confirmPasswordPlaceholder")}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                className={inputClassName}
              />
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="mt-2 h-11 w-full rounded-xl bg-gradient-to-r from-[#7C04FB] to-[#6502D1] font-semibold text-white shadow-[0_6px_20px_-4px_rgba(124,4,251,0.5)] transition-all hover:from-[#891BFF] hover:to-[#6E05E0] hover:shadow-[0_8px_24px_-4px_rgba(124,4,251,0.6)] active:scale-[0.99] focus-visible:ring-4 focus-visible:ring-[#7C04FB]/30 disabled:opacity-50"
            >
              {loading ? t("creating") : t("submit")}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-[#5B4E75] dark:text-[#B4A7D6]">
            {t("haveAccount")}{" "}
            <Link
              href={
                inviteToken
                  ? `/login?invite=${encodeURIComponent(inviteToken)}`
                  : "/login"
              }
              className="font-semibold text-[#7C04FB] underline-offset-4 hover:text-[#5F02C4] hover:underline dark:text-[#B370FF] dark:hover:text-[#C896FF]"
            >
              {t("signIn")}
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
