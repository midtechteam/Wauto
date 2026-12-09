"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Building2,
  DollarSign,
  Loader2,
  MessageSquare,
  ShieldCheck,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatCurrency } from "@/lib/currency";
import {
  fetchAdminOverview,
  getCachedAdminOverview,
} from "@/lib/admin/overview-client";

interface AdminOverviewResponse {
  currency: string;
  summary: {
    totalCustomers: number;
    totalWorkspaces: number;
    totalConversations: number;
    totalMessages: number;
    totalAutomations: number;
    activeAutomations: number;
    openDealsCount: number;
    wonDealsCount: number;
    totalPipelineValue: number;
    wonRevenueValue: number;
  };
  customers: Array<{
    name: string | null;
    phone: string;
    email: string | null;
    company: string | null;
    workspace: string;
    createdAt: string;
  }>;
}

export default function AdminDashboardOverviewPage() {
  const [data, setData] = useState<AdminOverviewResponse | null>(() =>
    getCachedAdminOverview<AdminOverviewResponse>(),
  );
  const [loading, setLoading] = useState(() => !getCachedAdminOverview());

  useEffect(() => {
    let cancelled = false;
    fetchAdminOverview<AdminOverviewResponse>("Failed to load admin overview")
      .then((body) => {
        if (!cancelled) setData(body);
      })
      .catch((err) => {
        if (!cancelled) {
          toast.error(err instanceof Error ? err.message : "Load failed");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (loading && !data) {
    return (
      <div className="flex h-72 items-center justify-center">
        <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
          <Loader2 className="size-5 animate-spin text-primary" />
          Loading Admin Overview…
        </div>
      </div>
    );
  }

  const summary = data?.summary;
  const currency = data?.currency ?? "USD";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary-soft px-2.5 py-0.5 text-xs font-semibold text-primary">
            <ShieldCheck className="size-3.5" />
            Administrator Overview
          </span>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground">
            Admin Dashboard
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Centralized platform overview across customers, finance records, and
            live dashboard operations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/whatsapp-automation"
            className={buttonVariants({ variant: "secondary", size: "sm" })}
          >
            <Zap className="size-4" />
            WhatsApp Automation
          </Link>
          <Link
            href="/admin/current-dashboard"
            className={buttonVariants({ size: "sm" })}
          >
            <Activity className="size-4" />
            Current Dashboard Details
          </Link>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card size="sm" className="px-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Total Customers
            </span>
            <span className="flex size-8 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <Users className="size-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">
            {summary?.totalCustomers ?? 0}
          </p>
          <p className="text-xs text-muted-foreground">
            Across {summary?.totalWorkspaces ?? 0} workspace(s)
          </p>
        </Card>

        <Card size="sm" className="px-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Pipeline Finance
            </span>
            <span className="flex size-8 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <DollarSign className="size-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">
            {formatCurrency(summary?.totalPipelineValue ?? 0, currency)}
          </p>
          <p className="text-xs text-muted-foreground">
            {summary?.openDealsCount ?? 0} open deals
          </p>
        </Card>

        <Card size="sm" className="px-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Won Revenue
            </span>
            <span className="flex size-8 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <TrendingUp className="size-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">
            {formatCurrency(summary?.wonRevenueValue ?? 0, currency)}
          </p>
          <p className="text-xs text-muted-foreground">
            {summary?.wonDealsCount ?? 0} closed-won deals
          </p>
        </Card>

        <Card size="sm" className="px-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Messaging &amp; Automations
            </span>
            <span className="flex size-8 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <MessageSquare className="size-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">
            {summary?.totalMessages ?? 0}
          </p>
          <p className="text-xs text-muted-foreground">
            {summary?.activeAutomations ?? 0} / {summary?.totalAutomations ?? 0}{" "}
            active automations
          </p>
        </Card>
      </div>

      {/* Quick Navigation to Admin Sections */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Link href="/admin/customers" className="group block">
          <Card className="h-full transition-all hover:border-primary/40 hover:shadow-md hover:shadow-primary/5">
            <CardHeader className="flex-row items-start gap-3 space-y-0">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary ring-1 ring-primary/20 transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <Users className="size-4.5" />
              </span>
              <div className="min-w-0 flex-1">
                <CardTitle className="flex items-center justify-between text-base">
                  <span>Customers</span>
                  <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                </CardTitle>
                <CardDescription className="mt-1">
                  Inspect customer records, tags, and company details cleanly
                  without exposing customer IDs.
                </CardDescription>
              </div>
            </CardHeader>
          </Card>
        </Link>

        <Link href="/admin/finance" className="group block">
          <Card className="h-full transition-all hover:border-primary/40 hover:shadow-md hover:shadow-primary/5">
            <CardHeader className="flex-row items-start gap-3 space-y-0">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary ring-1 ring-primary/20 transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <DollarSign className="size-4.5" />
              </span>
              <div className="min-w-0 flex-1">
                <CardTitle className="flex items-center justify-between text-base">
                  <span>Finance</span>
                  <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                </CardTitle>
                <CardDescription className="mt-1">
                  Review pipeline value, weighted forecasts, stage totals, and
                  deal payment records.
                </CardDescription>
              </div>
            </CardHeader>
          </Card>
        </Link>

        <Link href="/admin/current-dashboard" className="group block">
          <Card className="h-full transition-all hover:border-primary/40 hover:shadow-md hover:shadow-primary/5">
            <CardHeader className="flex-row items-start gap-3 space-y-0">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary ring-1 ring-primary/20 transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <Activity className="size-4.5" />
              </span>
              <div className="min-w-0 flex-1">
                <CardTitle className="flex items-center justify-between text-base">
                  <span>Current Dashboard Details</span>
                  <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                </CardTitle>
                <CardDescription className="mt-1">
                  Access the complete existing operational dashboard KPIs,
                  charts, reply queue, and activity feed.
                </CardDescription>
              </div>
            </CardHeader>
          </Card>
        </Link>
      </div>

      {/* Recent Customers Snapshot (no IDs rendered) */}
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Recent Customer Records</CardTitle>
            <CardDescription>
              Latest contacts across the platform
            </CardDescription>
          </div>
          <Link
            href="/admin/customers"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            View all customers
          </Link>
        </CardHeader>
        <CardContent>
          {!data?.customers.length ? (
            <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              No customer records found yet.
            </div>
          ) : (
            <div className="divide-y divide-border/70">
              {data.customers.slice(0, 6).map((c, idx) => (
                <div
                  key={`${c.phone}-${idx}`}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {c.name || c.phone || "Unnamed Contact"}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {[c.phone, c.email, c.company].filter(Boolean).join(" · ") ||
                        "No additional contact details"}
                    </p>
                  </div>
                  <Badge variant="secondary" className="gap-1">
                    <Building2 className="size-3" />
                    {c.workspace}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
