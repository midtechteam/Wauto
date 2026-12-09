"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import {
  Activity,
  ArrowLeft,
  DollarSign,
  LayoutDashboard,
  LogOut,
  Settings,
  User,
  Users,
  X,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import { BrandLogo } from "@/components/brand/brand-logo";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface AdminNavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  exact?: boolean;
}

// Exact required sidebar navigation order for the Admin Dashboard:
// 1. Overview
// 2. Customers
// 3. Finance
// 4. Current Dashboard Details
const ADMIN_NAV_ITEMS: readonly AdminNavItem[] = [
  {
    href: "/admin",
    label: "Overview",
    icon: LayoutDashboard,
    exact: true,
  },
  {
    href: "/admin/customers",
    label: "Customers",
    icon: Users,
  },
  {
    href: "/admin/finance",
    label: "Finance",
    icon: DollarSign,
  },
  {
    href: "/admin/current-dashboard",
    label: "Current Dashboard Details",
    icon: Activity,
  },
] as const;

interface AdminSidebarProps {
  open?: boolean;
  onClose?: () => void;
}

export function AdminSidebar({ open = false, onClose }: AdminSidebarProps) {
  const pathname = usePathname();
  const { profile, signOut } = useAuth();

  useEffect(() => {
    onClose?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  return (
    <>
      <button
        type="button"
        aria-label="Close navigation menu"
        onClick={onClose}
        className={cn(
          "fixed inset-0 z-30 bg-background/70 backdrop-blur-sm transition-opacity lg:hidden",
          open
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0",
        )}
      />

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex h-full w-64 flex-col border-r border-sidebar-border bg-sidebar/95 backdrop-blur-xl shadow-2xl lg:shadow-none",
          "transition-transform duration-200 ease-out will-change-transform",
          open ? "translate-x-0" : "-translate-x-full",
          "lg:static lg:z-0 lg:w-[260px] lg:translate-x-0 lg:transition-none",
        )}
        aria-label="Admin navigation"
      >
        {/* Top-left logo + Admin badge */}
        <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-sidebar-border px-4">
          <Link
            href="/admin"
            className="group flex min-w-0 items-center gap-2.5 rounded-xl py-1 pr-2 transition-opacity hover:opacity-90"
          >
            <BrandLogo size="md" />
            <div className="flex min-w-0 items-center gap-1.5">
              <span className="truncate text-[15px] font-bold tracking-tight text-sidebar-foreground">
                Zpecto
              </span>
              <span className="rounded-full border border-primary bg-primary px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-primary-foreground shadow-2xs">
                ADMIN
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-sidebar-border/80 bg-card/70 text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary-soft/60 hover:text-primary lg:hidden"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Exact 4 Admin navigation options */}
        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <div className="px-2.5 pb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            Admin Console
          </div>
          <ul className="flex flex-col gap-1.5">
            {ADMIN_NAV_ITEMS.map((item) => {
              const isActive = item.exact
                ? pathname === item.href
                : pathname.startsWith(item.href);
              const Icon = item.icon;

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={cn(
                      "group flex items-center gap-3 rounded-xl px-2.5 py-2.5 text-sm transition-all duration-150",
                      isActive
                        ? "bg-primary-soft font-semibold text-foreground ring-1 ring-primary/25 shadow-2xs"
                        : "font-medium text-muted-foreground hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground",
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-7 shrink-0 items-center justify-center rounded-lg transition-all duration-150",
                        isActive
                          ? "bg-gradient-to-b from-primary to-primary-hover text-primary-foreground shadow-xs shadow-primary/35"
                          : "bg-muted/70 text-muted-foreground group-hover:bg-primary/15 group-hover:text-primary",
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="flex-1 truncate">{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="my-4 border-t border-sidebar-border/80" />

          <ul className="flex flex-col gap-1.5">
            <li>
              <Link
                href="/admin/settings"
                className={cn(
                  "group flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm transition-all duration-150",
                  pathname.startsWith("/admin/settings")
                    ? "bg-primary-soft font-semibold text-foreground ring-1 ring-primary/25 shadow-2xs"
                    : "font-medium text-muted-foreground hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground",
                )}
              >
                <span
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-lg transition-all duration-150",
                    pathname.startsWith("/admin/settings")
                      ? "bg-gradient-to-b from-primary to-primary-hover text-primary-foreground shadow-xs shadow-primary/35"
                      : "bg-muted/70 text-muted-foreground group-hover:bg-primary/15 group-hover:text-primary",
                  )}
                >
                  <Settings className="h-4 w-4" />
                </span>
                <span className="flex-1 truncate">Settings</span>
              </Link>
            </li>
            <li>
              <Link
                href="/inbox"
                className="group flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm font-medium text-muted-foreground transition-all hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground"
              >
                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-muted/70 text-muted-foreground transition-colors group-hover:bg-primary/15 group-hover:text-primary">
                  <ArrowLeft className="h-4 w-4" />
                </span>
                <span className="flex-1 truncate">Open CRM Workspace</span>
              </Link>
            </li>
          </ul>
        </nav>

        {/* Admin profile footer */}
        <div className="shrink-0 border-t border-sidebar-border/80 p-3">
          <DropdownMenu>
            <DropdownMenuTrigger className="flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-sidebar-border/80 bg-card/70 px-2.5 py-2 text-left shadow-2xs transition-all hover:border-primary/35 hover:bg-sidebar-accent/70 focus:outline-none data-popup-open:border-primary/40 data-popup-open:bg-sidebar-accent/70">
              <Avatar className="size-8 shrink-0 ring-1 ring-primary/25">
                {profile?.avatar_url ? (
                  <AvatarImage
                    src={profile.avatar_url}
                    alt={profile.full_name ?? "Admin"}
                  />
                ) : null}
                <AvatarFallback className="bg-primary/10 text-sm font-medium text-primary">
                  {profile?.full_name?.charAt(0)?.toUpperCase() ??
                    profile?.email?.charAt(0)?.toUpperCase() ??
                    "A"}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">
                  {profile?.full_name ?? "Administrator"}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {profile?.email ?? ""}
                </p>
              </div>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              side="top"
              sideOffset={6}
              className="min-w-56 bg-popover text-popover-foreground ring-border"
            >
              <DropdownMenuItem
                render={
                  <Link
                    href="/admin/settings?tab=profile"
                    onClick={onClose}
                    className="text-popover-foreground focus:bg-accent focus:text-accent-foreground"
                  />
                }
              >
                <User className="size-4" />
                Profile
              </DropdownMenuItem>
              <DropdownMenuItem
                render={
                  <Link
                    href="/admin/settings"
                    onClick={onClose}
                    className="text-popover-foreground focus:bg-accent focus:text-accent-foreground"
                  />
                }
              >
                <Settings className="size-4" />
                Settings
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-border" />
              <DropdownMenuItem
                onClick={signOut}
                className="text-popover-foreground focus:bg-accent focus:text-accent-foreground"
              >
                <LogOut className="size-4" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>
    </>
  );
}
