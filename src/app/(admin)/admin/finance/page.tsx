"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  DollarSign,
  GitBranch,
  Loader2,
  Target,
  TrendingUp,
  Trophy,
  XCircle,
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatCurrency } from "@/lib/currency";
import { cn } from "@/lib/utils";
import {
  fetchAdminOverview,
  getCachedAdminOverview,
} from "@/lib/admin/overview-client";

interface FinancePayload {
  currency: string;
  finance: {
    totalDeals: number;
    openDealsCount: number;
    wonDealsCount: number;
    lostDealsCount: number;
    totalPipelineValue: number;
    openDealsValue: number;
    wonRevenueValue: number;
    avgDealSize: number;
    weightedValue: number;
    wonThisMonth: number;
    lostThisMonth: number;
    stageBreakdown: Array<{
      stageName: string;
      pipelineName: string;
      dealCount: number;
      totalValue: number;
    }>;
    deals: Array<{
      title: string;
      value: number;
      status: "open" | "won" | "lost";
      stageName: string;
      pipelineName: string;
      customerName: string;
      company: string | null;
      createdAt: string;
      updatedAt: string;
    }>;
  };
}

const DEAL_STATUS_BADGE: Record<"open" | "won" | "lost", string> = {
  open: "border-primary/30 bg-primary-soft text-primary",
  won: "border-emerald-500/35 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300",
  lost: "border-red-500/35 bg-red-500/10 text-red-600 dark:text-red-400",
};

export default function AdminFinancePage() {
  const [payload, setPayload] = useState<FinancePayload | null>(() =>
    getCachedAdminOverview<FinancePayload>(),
  );
  const [loading, setLoading] = useState(() => !getCachedAdminOverview());
  const [statusFilter, setStatusFilter] = useState<"all" | "open" | "won" | "lost">("all");

  useEffect(() => {
    let cancelled = false;
    fetchAdminOverview<FinancePayload>("Failed to load finance data")
      .then((body) => {
        if (!cancelled) setPayload(body);
      })
      .catch((err) => {
        if (!cancelled) {
          toast.error(
            err instanceof Error ? err.message : "Failed to load finance data",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const finance = payload?.finance;
  const currency = payload?.currency ?? "USD";

  const filteredDeals = useMemo(() => {
    const list = finance?.deals ?? [];
    if (statusFilter === "all") return list;
    return list.filter((d) => d.status === statusFilter);
  }, [finance?.deals, statusFilter]);

  const maxStageValue = useMemo(
    () =>
      Math.max(
        1,
        ...(finance?.stageBreakdown ?? []).map((s) => s.totalValue),
      ),
    [finance?.stageBreakdown],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Finance
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Pipeline revenue metrics, weighted forecasts, and deal payment
            records.
          </p>
        </div>
        <Link href="/pipelines" className={buttonVariants({ size: "sm" })}>
          <GitBranch className="size-4" />
          Open Pipelines
        </Link>
      </div>

      {loading && !finance ? (
        <div className="flex h-64 items-center justify-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-5 animate-spin text-primary" />
          Loading finance details…
        </div>
      ) : (
        <>
          {/* Existing Pipeline Finance Calculations */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <Card size="sm" className="px-4">
              <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <BarChart3 className="size-3.5 text-primary" />
                Total Deals
              </div>
              <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">
                {finance?.totalDeals ?? 0}
              </p>
            </Card>
            <Card size="sm" className="px-4">
              <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <DollarSign className="size-3.5 text-primary" />
                Pipeline Value
              </div>
              <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">
                {formatCurrency(finance?.totalPipelineValue ?? 0, currency)}
              </p>
            </Card>
            <Card size="sm" className="px-4">
              <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Target className="size-3.5 text-primary" />
                Average Deal Size
              </div>
              <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">
                {formatCurrency(finance?.avgDealSize ?? 0, currency)}
              </p>
            </Card>
            <Card size="sm" className="px-4">
              <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <TrendingUp className="size-3.5 text-primary" />
                Weighted Forecast
              </div>
              <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">
                {formatCurrency(finance?.weightedValue ?? 0, currency)}
              </p>
            </Card>
            <Card size="sm" className="px-4">
              <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Trophy className="size-3.5 text-emerald-500" />
                Won This Month
              </div>
              <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">
                {finance?.wonThisMonth ?? 0}
              </p>
              <p className="text-xs text-muted-foreground">
                {formatCurrency(finance?.wonRevenueValue ?? 0, currency)} total won
              </p>
            </Card>
            <Card size="sm" className="px-4">
              <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <XCircle className="size-3.5 text-red-500" />
                Lost This Month
              </div>
              <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">
                {finance?.lostThisMonth ?? 0}
              </p>
            </Card>
          </div>

          {/* Stage Revenue Breakdown */}
          <Card>
            <CardHeader>
              <CardTitle>Stage Value Breakdown</CardTitle>
              <CardDescription>
                Active pipeline deal totals grouped by stage
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!finance?.stageBreakdown.length ? (
                <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                  No pipeline stages configured yet.
                </div>
              ) : (
                <ul className="space-y-3">
                  {finance.stageBreakdown.map((stage, idx) => (
                    <li
                      key={`${stage.pipelineName}-${stage.stageName}-${idx}`}
                      className="grid grid-cols-[10rem_minmax(0,1fr)_auto] items-center gap-3 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-foreground">
                          {stage.stageName}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {stage.pipelineName} · {stage.dealCount} deals
                        </p>
                      </div>
                      <div className="h-4 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-primary to-primary-hover"
                          style={{
                            width: `${(stage.totalValue / maxStageValue) * 100}%`,
                          }}
                        />
                      </div>
                      <span className="font-semibold tabular-nums text-foreground">
                        {formatCurrency(stage.totalValue, currency)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Deal & Payment Records */}
          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Deal &amp; Revenue Records</CardTitle>
                <CardDescription>
                  Existing pipeline deal amounts and statuses
                </CardDescription>
              </div>
              <Tabs
                value={statusFilter}
                onValueChange={(v) =>
                  setStatusFilter((v as "all" | "open" | "won" | "lost") ?? "all")
                }
              >
                <TabsList>
                  <TabsTrigger value="all">All</TabsTrigger>
                  <TabsTrigger value="open">Open</TabsTrigger>
                  <TabsTrigger value="won">Won</TabsTrigger>
                  <TabsTrigger value="lost">Lost</TabsTrigger>
                </TabsList>
              </Tabs>
            </CardHeader>
            <CardContent>
              {filteredDeals.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
                  No deal records match this filter.
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Deal</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Pipeline / Stage</TableHead>
                      <TableHead>Value</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Updated</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredDeals.map((deal, idx) => (
                      <TableRow key={`${deal.title}-${idx}`}>
                        <TableCell className="font-medium text-foreground">
                          {deal.title}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          <div>{deal.customerName}</div>
                          {deal.company ? (
                            <div className="text-xs">{deal.company}</div>
                          ) : null}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {deal.pipelineName} · {deal.stageName}
                        </TableCell>
                        <TableCell className="font-semibold tabular-nums text-foreground">
                          {formatCurrency(deal.value, currency)}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={cn(
                              "capitalize",
                              DEAL_STATUS_BADGE[deal.status],
                            )}
                          >
                            {deal.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {new Date(deal.updatedAt).toLocaleDateString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
