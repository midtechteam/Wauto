"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { LogOut, Menu, Settings as SettingsIcon, ShieldCheck, User } from "lucide-react";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { BrandLogo } from "@/components/brand/brand-logo";
import { ModeToggle } from "@/components/layout/mode-toggle";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";

const pageTitles: Record<string, string> = {
  "/dashboard": "dashboard",
  "/inbox": "inbox",
  "/notifications": "notifications",
  "/contacts": "contacts",
  "/pipelines": "pipelines",
  "/broadcasts": "broadcasts",
  "/automations": "automations",
  "/settings": "settings",
};

const ADMIN_ROUTE_LABELS: Record<string, string> = {
  "/admin/customers": "Customers",
  "/admin/finance": "Finance",
  "/admin/current-dashboard": "Current Dashboard Details",
  "/admin/whatsapp-automation": "WhatsApp Automation",
  "/admin/settings": "Settings",
  "/admin": "Overview",
};

function getPageTitleKey(pathname: string): string {
  if (pageTitles[pathname]) return pageTitles[pathname];
  const match = Object.entries(pageTitles).find(([path]) =>
    pathname.startsWith(path),
  );
  return match ? match[1] : "dashboard";
}

function getAdminRouteLabel(pathname: string): string | null {
  if (ADMIN_ROUTE_LABELS[pathname]) return ADMIN_ROUTE_LABELS[pathname];
  const match = Object.entries(ADMIN_ROUTE_LABELS).find(([path]) =>
    pathname.startsWith(path),
  );
  return match ? match[1] : null;
}

interface HeaderProps {
  /** Wired to the shell's drawer state. Used only on mobile — the
   *  hamburger button is hidden on lg+. */
  onOpenSidebar?: () => void;
}

export function Header({ onOpenSidebar }: HeaderProps) {
  const t = useTranslations("Header");
  const pathname = usePathname();
  const { profile, isPlatformAdmin, signOut } = useAuth();
  const adminTitle = isPlatformAdmin ? getAdminRouteLabel(pathname) : null;
  const titleKey = getPageTitleKey(pathname);
  const displayTitle = adminTitle ?? t(titleKey as string);
  const homeHref = isPlatformAdmin ? "/admin" : "/dashboard";
  const isOnAdmin = pathname.startsWith("/admin");

  const initial =
    profile?.full_name?.charAt(0)?.toUpperCase() ??
    profile?.email?.charAt(0)?.toUpperCase() ??
    "U";

  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border/75 bg-card/75 px-4 backdrop-blur-xl lg:px-6">
      <div className="flex min-w-0 items-center gap-2.5">
        {/* Hamburger — mobile only. 44×44 hit target per Apple HIG. */}
        <button
          type="button"
          onClick={onOpenSidebar}
          aria-label={t("openMenu")}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-border/80 bg-card text-muted-foreground shadow-2xs transition-colors hover:border-primary/40 hover:bg-primary-soft/60 hover:text-primary lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
        <Link href={homeHref} className="shrink-0 lg:hidden" aria-label="Home">
          <BrandLogo size="sm" />
        </Link>
        <span
          className="hidden h-5 w-1 shrink-0 rounded-full bg-gradient-to-b from-primary to-primary-hover lg:block"
          aria-hidden
        />
        <h1 className="truncate text-base font-semibold tracking-tight text-foreground sm:text-lg">
          {displayTitle}
        </h1>
      </div>

      <div className="flex items-center gap-2">
        {isPlatformAdmin ? (
          <Link
            href="/admin"
            className={cn(
              buttonVariants({
                variant: isOnAdmin ? "default" : "secondary",
                size: "sm",
              }),
              "gap-1.5 font-semibold",
            )}
          >
            <ShieldCheck className="size-4" />
            <span>Admin</span>
          </Link>
        ) : null}

        <ModeToggle />

        <DropdownMenu>
          <DropdownMenuTrigger
            className="flex cursor-pointer items-center gap-2 rounded-full border border-border/80 bg-card/90 p-1 shadow-2xs transition-all hover:border-primary/40 hover:bg-primary-soft/40 focus:outline-none data-popup-open:border-primary/40 data-popup-open:bg-primary-soft/40 sm:gap-2.5 sm:pr-3.5"
            aria-label={t("openAccountMenu")}
          >
            <Avatar className="size-7.5 ring-1 ring-primary/25">
              {profile?.avatar_url ? (
                <AvatarImage
                  src={profile.avatar_url}
                  alt={profile.full_name ?? t("defaultAvatar")}
                />
              ) : null}
              <AvatarFallback className="bg-primary/10 text-sm font-medium text-primary">
                {initial}
              </AvatarFallback>
            </Avatar>
            <span className="hidden text-sm font-medium text-foreground sm:inline">
              {profile?.full_name ?? t("defaultUser")}
            </span>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            sideOffset={6}
            className="min-w-56 bg-popover text-popover-foreground ring-border"
          >
            <div className="px-2 py-1.5">
              <p className="truncate text-sm font-medium text-foreground">
                {profile?.full_name ?? t("defaultUser")}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {profile?.email ?? ""}
              </p>
            </div>
            <DropdownMenuSeparator className="bg-border" />
            <DropdownMenuItem
              render={
                <Link
                  href={isOnAdmin ? "/admin/settings?tab=profile" : "/settings?tab=profile"}
                  className="text-popover-foreground focus:bg-accent focus:text-accent-foreground"
                />
              }
            >
              <User className="size-4" />
              {t("menuProfile")}
            </DropdownMenuItem>
            <DropdownMenuItem
              render={
                <Link
                  href={isOnAdmin ? "/admin/settings?tab=whatsapp" : "/settings?tab=whatsapp"}
                  className="text-popover-foreground focus:bg-accent focus:text-accent-foreground"
                />
              }
            >
              <SettingsIcon className="size-4" />
              {t("menuSettings")}
            </DropdownMenuItem>
            <DropdownMenuSeparator className="bg-border" />
            <DropdownMenuItem
              onClick={signOut}
              className="text-popover-foreground focus:bg-accent focus:text-accent-foreground"
            >
              <LogOut className="size-4" />
              {t("menuSignOut")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
