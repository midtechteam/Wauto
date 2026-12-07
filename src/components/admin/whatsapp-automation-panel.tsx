"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  Loader2,
  MessageSquare,
  Pause,
  Phone,
  Play,
  Plug,
  Power,
  RefreshCw,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Unplug,
  XCircle,
  Zap,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TemplateManager } from "@/components/settings/template-manager";
import { WhatsAppConfig } from "@/components/settings/whatsapp-config";
import { cn } from "@/lib/utils";
import type { TemplateButton } from "@/types";

interface AdminConnectionRow {
  id: string;
  phone_number_id: string;
  waba_id?: string | null;
  status: string;
  connected_at?: string | null;
  registered_at?: string | null;
  last_registration_error?: string | null;
}

interface LivePhoneInfo {
  connected: boolean;
  reason?: string;
  message?: string;
  phone_info?: {
    display_phone_number?: string;
    verified_name?: string;
    quality_rating?: string;
  };
}

interface AutomationRow {
  id: string;
  name: string;
  description?: string | null;
  trigger_type: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

interface TemplateRow {
  id: string;
  name: string;
  category: string;
  language?: string | null;
  header_type?: string | null;
  header_content?: string | null;
  body_text: string;
  footer_text?: string | null;
  buttons?: TemplateButton[] | null;
  sample_values?: { body?: string[]; header?: string[] } | null;
  status?: string | null;
}

interface AutomationLogRow {
  id: string;
  status: string;
  error?: string | null;
  created_at: string;
  automation?: { name?: string | null } | null;
  contact?: { name?: string | null; phone?: string | null } | null;
}

interface MessageLogRow {
  id: string;
  content_type: string;
  content_text?: string | null;
  template_name?: string | null;
  status: string;
  error_title?: string | null;
  error_details?: string | null;
  created_at: string;
  sender_type: string;
}

interface AdminAutomationPayload {
  config: AdminConnectionRow | null;
  automationEnabled: boolean;
  automations: AutomationRow[];
  flows: Array<{ id: string; name: string; is_active: boolean }>;
  templates: TemplateRow[];
  automationLogs: AutomationLogRow[];
  recentMessages: MessageLogRow[];
  deliverySummary: {
    total: number;
    delivered: number;
    failed: number;
  };
}

function formatDateTime(iso?: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function substituteVars(text: string, vars: Record<string, string>): string {
  return text.replace(/\{\{\s*(\d+)\s*\}\}/g, (_, idx) => {
    const val = vars[idx]?.trim();
    return val ? val : `{{${idx}}}`;
  });
}

function extractBodyVarIndices(text: string): string[] {
  const found = new Set<string>();
  const matches = text.matchAll(/\{\{\s*(\d+)\s*\}\}/g);
  for (const m of matches) {
    if (m[1]) found.add(m[1]);
  }
  return Array.from(found).sort((a, b) => Number(a) - Number(b));
}

const MESSAGE_STATUS_BADGE: Record<string, string> = {
  read: "border-emerald-500/35 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300",
  delivered: "border-emerald-500/35 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300",
  sent: "border-primary/30 bg-primary-soft text-primary",
  sending: "border-amber-500/35 bg-amber-500/10 text-amber-600 dark:text-amber-300",
  failed: "border-red-500/35 bg-red-500/10 text-red-600 dark:text-red-400",
};

export function WhatsAppAutomationPanel() {
  const [data, setData] = useState<AdminAutomationPayload | null>(null);
  const [livePhone, setLivePhone] = useState<LivePhoneInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [showSetupForm, setShowSetupForm] = useState(false);
  const [disconnectOpen, setDisconnectOpen] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("");
  const [previewVars, setPreviewVars] = useState<Record<string, string>>({});

  const applyLoadedPayload = useCallback(
    (
      adminBody: AdminAutomationPayload,
      phoneBody: LivePhoneInfo | null,
    ) => {
      setData(adminBody);
      if (phoneBody) setLivePhone(phoneBody);
      if (!adminBody.config) setShowSetupForm(true);
      if (adminBody.templates.length > 0) {
        setSelectedTemplateId((prev) =>
          prev && adminBody.templates.some((t) => t.id === prev)
            ? prev
            : adminBody.templates[0].id,
        );
      }
    },
    [],
  );

  const fetchSnapshot = useCallback(async () => {
    const [adminRes, phoneRes] = await Promise.all([
      fetch("/api/admin/whatsapp-automation", { cache: "no-store" }),
      fetch("/api/whatsapp/config", { cache: "no-store" }),
    ]);
    if (!adminRes.ok) {
      const errBody = await adminRes.json().catch(() => null);
      throw new Error(errBody?.error || "Failed to load automation controls");
    }
    const adminBody = (await adminRes.json()) as AdminAutomationPayload;
    const phoneBody = phoneRes.ok
      ? ((await phoneRes.json()) as LivePhoneInfo)
      : null;
    return { adminBody, phoneBody };
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const { adminBody, phoneBody } = await fetchSnapshot();
      applyLoadedPayload(adminBody, phoneBody);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to load admin controls",
      );
    } finally {
      setLoading(false);
    }
  }, [applyLoadedPayload, fetchSnapshot]);

  useEffect(() => {
    let cancelled = false;
    fetchSnapshot()
      .then(({ adminBody, phoneBody }) => {
        if (!cancelled) applyLoadedPayload(adminBody, phoneBody);
      })
      .catch((err) => {
        if (!cancelled) {
          toast.error(
            err instanceof Error ? err.message : "Failed to load admin controls",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [applyLoadedPayload, fetchSnapshot]);

  const runAction = async (
    payload: Record<string, unknown>,
    successMsg: string,
    key: string,
  ) => {
    setBusyAction(key);
    try {
      const res = await fetch("/api/admin/whatsapp-automation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.error || "Action failed");
      }
      toast.success(successMsg);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed");
    } finally {
      setBusyAction(null);
    }
  };

  const isConnected = Boolean(
    livePhone?.connected || data?.config?.status === "connected",
  );
  const connectedNumber =
    livePhone?.phone_info?.display_phone_number ||
    (data?.config?.phone_number_id
      ? `Phone ID ${data.config.phone_number_id}`
      : null);

  const activeAutomationsCount = useMemo(
    () => (data?.automations ?? []).filter((a) => a.is_active).length,
    [data?.automations],
  );

  const selectedTemplate = useMemo(
    () =>
      (data?.templates ?? []).find((t) => t.id === selectedTemplateId) ?? null,
    [data?.templates, selectedTemplateId],
  );

  const bodyVarIndices = useMemo(
    () =>
      selectedTemplate ? extractBodyVarIndices(selectedTemplate.body_text) : [],
    [selectedTemplate],
  );

  const effectivePreviewVars = useMemo(() => {
    if (!selectedTemplate) return {};
    const samples = selectedTemplate.sample_values?.body ?? [];
    const out: Record<string, string> = {};
    bodyVarIndices.forEach((idx, i) => {
      out[idx] = previewVars[idx] ?? samples[i] ?? "";
    });
    return out;
  }, [selectedTemplate, bodyVarIndices, previewVars]);

  if (loading && !data) {
    return (
      <div className="flex h-72 items-center justify-center">
        <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
          <Loader2 className="size-5 animate-spin text-primary" />
          Loading WhatsApp Automation controls…
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Admin Hero & Status Overview */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary-soft px-2.5 py-0.5 text-xs font-semibold text-primary">
              <ShieldCheck className="size-3.5" />
              Administrator Only
            </span>
          </div>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground">
            WhatsApp Automation Control Center
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage Meta WhatsApp Cloud API connection, automation execution,
            message templates, and live delivery activity.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={loadAll}
          disabled={loading}
        >
          <RefreshCw className={cn("size-4", loading && "animate-spin")} />
          Refresh
        </Button>
      </div>

      {/* Top Status KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card size="sm" className="px-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              WhatsApp Connection
            </span>
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                isConnected
                  ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300"
                  : "border-red-500/35 bg-red-500/10 text-red-600 dark:text-red-400",
              )}
            >
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  isConnected ? "bg-emerald-500" : "bg-red-500",
                )}
              />
              {isConnected ? "Connected" : "Disconnected"}
            </span>
          </div>
          <p className="mt-2 truncate text-base font-semibold text-foreground">
            {connectedNumber ?? "No business number"}
          </p>
          <p className="text-xs text-muted-foreground">
            {livePhone?.phone_info?.verified_name ||
              (isConnected
                ? "Cloud API active"
                : "Configure credentials to connect")}
          </p>
        </Card>

        <Card size="sm" className="px-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Automation Status
            </span>
            <Badge variant={data?.automationEnabled ? "default" : "outline"}>
              {data?.automationEnabled ? "Enabled" : "Disabled"}
            </Badge>
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">
            {activeAutomationsCount} / {data?.automations.length ?? 0}
          </p>
          <p className="text-xs text-muted-foreground">
            Active automated workflows
          </p>
        </Card>

        <Card size="sm" className="px-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Message Templates
            </span>
            <span className="flex size-7 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <FileText className="size-3.5" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">
            {data?.templates.length ?? 0}
          </p>
          <p className="text-xs text-muted-foreground">
            Saved & Meta-synced templates
          </p>
        </Card>

        <Card size="sm" className="px-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Delivery Health
            </span>
            <span className="flex size-7 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <Activity className="size-3.5" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">
            {data?.deliverySummary.delivered ?? 0}
            <span className="ml-2 text-sm font-medium text-red-500">
              ({data?.deliverySummary.failed ?? 0} failed)
            </span>
          </p>
          <p className="text-xs text-muted-foreground">
            Recent automated & outbound messages
          </p>
        </Card>
      </div>

      {/* Organized Admin Controls Tabs */}
      <Tabs defaultValue="connection" className="space-y-4">
        <TabsList className="w-full flex-wrap justify-start sm:w-fit">
          <TabsTrigger value="connection" className="gap-1.5">
            <Plug className="size-3.5" />
            Connection
          </TabsTrigger>
          <TabsTrigger value="controls" className="gap-1.5">
            <SlidersHorizontal className="size-3.5" />
            Automation Controls
          </TabsTrigger>
          <TabsTrigger value="messages" className="gap-1.5">
            <MessageSquare className="size-3.5" />
            Message Management
          </TabsTrigger>
          <TabsTrigger value="activity" className="gap-1.5">
            <Activity className="size-3.5" />
            Automation Activity
          </TabsTrigger>
        </TabsList>

        {/* A. CONNECTION MANAGEMENT */}
        <TabsContent value="connection" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Phone className="size-4 text-primary" />
                  WhatsApp Connection Management
                </CardTitle>
                <CardDescription>
                  Connect your official Meta WhatsApp Business API account,
                  inspect the active business number, or disconnect.
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant={showSetupForm ? "secondary" : "default"}
                  size="sm"
                  onClick={() => setShowSetupForm((v) => !v)}
                >
                  <Plug className="size-4" />
                  {isConnected ? "Manage / Reconnect" : "Connect WhatsApp"}
                </Button>
                {data?.config ? (
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => setDisconnectOpen(true)}
                    disabled={busyAction === "disconnect"}
                  >
                    <Unplug className="size-4" />
                    Disconnect WhatsApp
                  </Button>
                ) : null}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 rounded-xl border border-border/80 bg-card-2/70 p-4 sm:grid-cols-3">
                <div>
                  <span className="text-xs font-medium text-muted-foreground">
                    Connection Status
                  </span>
                  <div className="mt-1 flex items-center gap-2">
                    {isConnected ? (
                      <CheckCircle2 className="size-4 text-emerald-500" />
                    ) : (
                      <XCircle className="size-4 text-red-500" />
                    )}
                    <span className="text-sm font-semibold text-foreground">
                      {isConnected ? "Connected" : "Disconnected"}
                    </span>
                  </div>
                </div>
                <div>
                  <span className="text-xs font-medium text-muted-foreground">
                    WhatsApp Business Number
                  </span>
                  <p className="mt-1 text-sm font-semibold text-foreground">
                    {connectedNumber ?? "Not configured"}
                  </p>
                </div>
                <div>
                  <span className="text-xs font-medium text-muted-foreground">
                    Verified Business Name
                  </span>
                  <p className="mt-1 text-sm font-semibold text-foreground">
                    {livePhone?.phone_info?.verified_name ?? "—"}
                  </p>
                </div>
              </div>

              {!isConnected && livePhone?.message ? (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-700 dark:text-amber-300">
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  <span>{livePhone.message}</span>
                </div>
              ) : null}
            </CardContent>
          </Card>

          {showSetupForm ? (
            <Card>
              <CardContent className="pt-2">
                <WhatsAppConfig />
              </CardContent>
            </Card>
          ) : null}
        </TabsContent>

        {/* B. AUTOMATION CONTROLS */}
        <TabsContent value="controls" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Power className="size-4 text-primary" />
                Global Automation Controls
              </CardTitle>
              <CardDescription>
                Enable or disable automated WhatsApp workflows, or start and
                stop all automations immediately.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border/80 bg-card-2/80 p-4 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5">
                    <span className="text-sm font-semibold text-foreground">
                      Enable / Disable WhatsApp Automation
                    </span>
                    <Badge
                      variant={
                        data?.automationEnabled ? "default" : "outline"
                      }
                    >
                      {data?.automationEnabled ? "Active" : "Paused"}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Disabling pauses all active automation workflows and message
                    flows immediately.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Switch
                    checked={Boolean(data?.automationEnabled)}
                    disabled={busyAction !== null}
                    onCheckedChange={(checked) =>
                      runAction(
                        { action: "set_enabled", enabled: checked },
                        checked
                          ? "WhatsApp Automation enabled"
                          : "WhatsApp Automation disabled",
                        "master-toggle",
                      )
                    }
                    aria-label="Enable or disable WhatsApp automation"
                  />
                  <Button
                    size="sm"
                    disabled={busyAction !== null}
                    onClick={() =>
                      runAction(
                        { action: "start_all" },
                        "Automations started",
                        "start-all",
                      )
                    }
                  >
                    {busyAction === "start-all" ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Play className="size-4" />
                    )}
                    Start Automation
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={busyAction !== null}
                    onClick={() =>
                      runAction(
                        { action: "stop_all" },
                        "All automations stopped",
                        "stop-all",
                      )
                    }
                  >
                    {busyAction === "stop-all" ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Pause className="size-4" />
                    )}
                    Stop Automation
                  </Button>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-foreground">
                    Configured Workflows
                  </h3>
                  <Link
                    href="/automations/new"
                    className={buttonVariants({ variant: "secondary", size: "sm" })}
                  >
                    <Zap className="size-3.5" />
                    New Automation
                  </Link>
                </div>

                {!data?.automations.length ? (
                  <div className="rounded-xl border border-dashed border-border p-8 text-center">
                    <p className="text-sm font-medium text-muted-foreground">
                      No automations configured yet.
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Create an automation workflow to start handling inbound
                      WhatsApp events automatically.
                    </p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Workflow</TableHead>
                        <TableHead>Trigger</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Control</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.automations.map((auto) => (
                        <TableRow key={auto.id}>
                          <TableCell className="font-medium text-foreground">
                            <div>{auto.name}</div>
                            {auto.description ? (
                              <div className="text-xs font-normal text-muted-foreground">
                                {auto.description}
                              </div>
                            ) : null}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {auto.trigger_type}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={auto.is_active ? "default" : "outline"}
                            >
                              {auto.is_active ? "Running" : "Stopped"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="inline-flex items-center gap-2">
                              <Switch
                                checked={auto.is_active}
                                disabled={busyAction !== null}
                                onCheckedChange={(checked) =>
                                  runAction(
                                    {
                                      action: "toggle_automation",
                                      id: auto.id,
                                      is_active: checked,
                                    },
                                    checked
                                      ? `Started "${auto.name}"`
                                      : `Stopped "${auto.name}"`,
                                    `toggle-${auto.id}`,
                                  )
                                }
                                aria-label={`Toggle ${auto.name}`}
                              />
                              <Link
                                href={`/automations/${auto.id}/edit`}
                                className={buttonVariants({
                                  variant: "ghost",
                                  size: "xs",
                                })}
                              >
                                Edit
                              </Link>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* C. MESSAGE MANAGEMENT */}
        <TabsContent value="messages" className="space-y-4">
          {/* Interactive Preview Before Sending */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Eye className="size-4 text-primary" />
                Preview Message Before Sending
              </CardTitle>
              <CardDescription>
                Select any saved WhatsApp template and test variable values to
                preview the exact rendered message.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!data?.templates.length ? (
                <p className="text-sm text-muted-foreground">
                  Create a template below to preview it here before sending.
                </p>
              ) : (
                <div className="grid gap-6 lg:grid-cols-2">
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <Label>Select Template</Label>
                      <Select
                        value={selectedTemplateId}
                        onValueChange={(v) => {
                          setSelectedTemplateId(v ?? "");
                          setPreviewVars({});
                        }}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Choose template" />
                        </SelectTrigger>
                        <SelectContent>
                          {data.templates.map((tpl) => (
                            <SelectItem key={tpl.id} value={tpl.id}>
                              {tpl.name} ({tpl.language ?? "en_US"})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {bodyVarIndices.length > 0 ? (
                      <div className="space-y-2.5">
                        <Label>Template Variables</Label>
                        {bodyVarIndices.map((idx) => (
                          <div
                            key={idx}
                            className="flex items-center gap-2"
                          >
                            <span className="w-16 shrink-0 rounded-lg bg-primary-soft px-2 py-1 text-center font-mono text-xs text-primary">
                              {`{{${idx}}}`}
                            </span>
                            <Input
                              value={effectivePreviewVars[idx] ?? ""}
                              onChange={(e) =>
                                setPreviewVars((prev) => ({
                                  ...prev,
                                  [idx]: e.target.value,
                                }))
                              }
                              placeholder={`Sample value for {{${idx}}}`}
                            />
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        This template contains no dynamic variables.
                      </p>
                    )}

                    <div className="flex items-center gap-2 pt-1">
                      <Link
                        href="/broadcasts/new"
                        className={buttonVariants({ size: "sm" })}
                      >
                        <Send className="size-3.5" />
                        Use in Broadcast
                      </Link>
                    </div>
                  </div>

                  {/* WhatsApp Bubble Preview */}
                  <div className="rounded-2xl border border-border/80 bg-card-2 p-4">
                    <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
                      <span>WhatsApp Message Preview</span>
                      {selectedTemplate?.status ? (
                        <Badge variant="secondary">
                          {selectedTemplate.status}
                        </Badge>
                      ) : null}
                    </div>
                    {selectedTemplate ? (
                      <div className="max-w-sm rounded-2xl rounded-tl-sm border border-primary/20 bg-card p-3.5 shadow-sm">
                        {selectedTemplate.header_type === "text" &&
                        selectedTemplate.header_content ? (
                          <p className="mb-1.5 text-sm font-semibold text-foreground">
                            {selectedTemplate.header_content}
                          </p>
                        ) : selectedTemplate.header_type ? (
                          <div className="mb-2 rounded-lg bg-primary-soft px-3 py-2 text-xs font-medium text-primary uppercase">
                            [{selectedTemplate.header_type} header]
                          </div>
                        ) : null}
                        <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                          {substituteVars(
                            selectedTemplate.body_text,
                            effectivePreviewVars,
                          )}
                        </p>
                        {selectedTemplate.footer_text ? (
                          <p className="mt-2 text-xs text-muted-foreground">
                            {selectedTemplate.footer_text}
                          </p>
                        ) : null}
                        {selectedTemplate.buttons?.length ? (
                          <div className="mt-3 space-y-1.5 border-t border-border/80 pt-2">
                            {selectedTemplate.buttons.map((b, idx) => (
                              <div
                                key={`${b.type}-${idx}`}
                                className="rounded-lg border border-primary/20 bg-primary-soft/50 py-1.5 text-center text-xs font-medium text-primary"
                              >
                                {b.text}
                              </div>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Create / Edit / Delete / Save Templates via existing TemplateManager */}
          <Card>
            <CardContent className="pt-2">
              <TemplateManager />
            </CardContent>
          </Card>
        </TabsContent>

        {/* D. AUTOMATION ACTIVITY */}
        <TabsContent value="activity" className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Zap className="size-4 text-primary" />
                  Automation Execution Logs
                </CardTitle>
                <CardDescription>
                  Recent automation runs with status, errors, and timestamps.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {!data?.automationLogs.length ? (
                  <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                    No automation executions recorded yet.
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Automation</TableHead>
                        <TableHead>Recipient</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Date &amp; Time</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.automationLogs.map((log) => {
                        const isFailed = log.status === "failed";
                        return (
                          <TableRow key={log.id}>
                            <TableCell className="font-medium text-foreground">
                              {log.automation?.name ?? "Workflow"}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {log.contact?.name ||
                                log.contact?.phone ||
                                "Contact"}
                            </TableCell>
                            <TableCell>
                              <span
                                className={cn(
                                  "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium",
                                  isFailed
                                    ? MESSAGE_STATUS_BADGE.failed
                                    : MESSAGE_STATUS_BADGE.delivered,
                                )}
                              >
                                {log.status}
                              </span>
                              {log.error ? (
                                <p className="mt-1 max-w-48 truncate text-[11px] text-red-500">
                                  {log.error}
                                </p>
                              ) : null}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              <span className="inline-flex items-center gap-1">
                                <Clock className="size-3" />
                                {formatDateTime(log.created_at)}
                              </span>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Send className="size-4 text-primary" />
                  Message Delivery &amp; Failed Status
                </CardTitle>
                <CardDescription>
                  Delivery status of automated and outbound WhatsApp messages.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {!data?.recentMessages.length ? (
                  <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                    No outbound WhatsApp messages recorded yet.
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Message</TableHead>
                        <TableHead>Delivery Status</TableHead>
                        <TableHead>Date &amp; Time</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.recentMessages.map((msg) => (
                        <TableRow key={msg.id}>
                          <TableCell className="max-w-48 truncate font-medium text-foreground">
                            {msg.template_name ||
                              msg.content_text ||
                              `[${msg.content_type}]`}
                          </TableCell>
                          <TableCell>
                            <span
                              className={cn(
                                "inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium capitalize",
                                MESSAGE_STATUS_BADGE[msg.status] ??
                                  "border-border bg-muted text-muted-foreground",
                              )}
                            >
                              {msg.status}
                            </span>
                            {msg.status === "failed" &&
                            (msg.error_title || msg.error_details) ? (
                              <p className="mt-1 max-w-44 truncate text-[11px] text-red-500">
                                {msg.error_title || msg.error_details}
                              </p>
                            ) : null}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {formatDateTime(msg.created_at)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Disconnect confirmation dialog */}
      <Dialog open={disconnectOpen} onOpenChange={setDisconnectOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Disconnect WhatsApp Business API?</DialogTitle>
            <DialogDescription>
              This removes the saved WhatsApp Cloud API credentials for this
              workspace and stops inbound/outbound messaging until reconnected.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDisconnectOpen(false)}
              disabled={busyAction === "disconnect"}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={busyAction === "disconnect"}
              onClick={async () => {
                await runAction(
                  { action: "disconnect" },
                  "WhatsApp disconnected",
                  "disconnect",
                );
                setDisconnectOpen(false);
                setShowSetupForm(true);
              }}
            >
              {busyAction === "disconnect" ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Disconnecting…
                </>
              ) : (
                "Disconnect WhatsApp"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
