import { NextResponse } from "next/server";
import { toErrorResponse } from "@/lib/auth/account";
import {
  createPlatformAdminServiceClient,
  requirePlatformAdmin,
} from "@/lib/auth/platform-admin-server";
import { DEFAULT_CURRENCY } from "@/lib/currency";

interface StageLite {
  id: string;
  pipeline_id: string;
  name: string;
  position: number;
}

function computeStageProbability(
  stage: StageLite,
  sortedStages: StageLite[],
): number {
  const n = sortedStages.length;
  if (n <= 1) return 1;
  const index = sortedStages.findIndex((s) => s.id === stage.id);
  if (index < 0) return 0;
  if (index === n - 1) return 1;
  const slots = n - 1;
  if (slots <= 1) return 0.1;
  const t = index / (slots - 1);
  return 0.1 + t * (0.9 - 0.1);
}

export async function GET() {
  try {
    await requirePlatformAdmin();
    const adminClient = createPlatformAdminServiceClient();

    const [
      accountsRes,
      contactsRes,
      contactTagsRes,
      tagsRes,
      pipelinesRes,
      stagesRes,
      dealsRes,
      conversationsCountRes,
      messagesCountRes,
      automationsRes,
    ] = await Promise.all([
      adminClient.from("accounts").select("id, name, default_currency"),
      adminClient
        .from("contacts")
        .select("id, account_id, name, phone, email, company, created_at")
        .order("created_at", { ascending: false })
        .limit(500),
      adminClient.from("contact_tags").select("contact_id, tag_id"),
      adminClient.from("tags").select("id, name, color"),
      adminClient.from("pipelines").select("id, name"),
      adminClient
        .from("pipeline_stages")
        .select("id, pipeline_id, name, position")
        .order("position", { ascending: true }),
      adminClient
        .from("deals")
        .select(
          "id, title, value, status, stage_id, pipeline_id, contact_id, created_at, updated_at",
        )
        .order("updated_at", { ascending: false })
        .limit(500),
      adminClient
        .from("conversations")
        .select("id", { count: "exact", head: true }),
      adminClient
        .from("messages")
        .select("id", { count: "exact", head: true }),
      adminClient
        .from("automations")
        .select("id, is_active"),
    ]);

    const queryErrors = [
      ["accounts", accountsRes.error],
      ["contacts", contactsRes.error],
      ["contact_tags", contactTagsRes.error],
      ["tags", tagsRes.error],
      ["pipelines", pipelinesRes.error],
      ["pipeline_stages", stagesRes.error],
      ["deals", dealsRes.error],
      ["conversations", conversationsCountRes.error],
      ["messages", messagesCountRes.error],
      ["automations", automationsRes.error],
    ].filter((entry): entry is [string, NonNullable<typeof accountsRes.error>] =>
      Boolean(entry[1]),
    );

    if (queryErrors.length > 0) {
      console.error(
        "[api/admin/overview] Supabase query error(s):",
        queryErrors.map(([table, error]) => ({
          table,
          message: error.message,
          code: error.code,
        })),
      );
    }

    const accounts = accountsRes.data ?? [];
    const accountById = new Map(accounts.map((a) => [a.id as string, a]));
    const defaultCurrency =
      (accounts[0]?.default_currency as string | undefined) ?? DEFAULT_CURRENCY;

    const tagsById = new Map(
      (tagsRes.data ?? []).map((t) => [
        t.id as string,
        { name: t.name as string, color: t.color as string },
      ]),
    );

    const tagsByContact = new Map<string, Array<{ name: string; color: string }>>();
    for (const ct of contactTagsRes.data ?? []) {
      const tag = tagsById.get(ct.tag_id as string);
      if (!tag) continue;
      const list = tagsByContact.get(ct.contact_id as string) ?? [];
      list.push(tag);
      tagsByContact.set(ct.contact_id as string, list);
    }

    const contacts = contactsRes.data ?? [];
    const contactById = new Map(contacts.map((c) => [c.id as string, c]));

    // Strip all customer / account / user IDs from the visible payload.
    const sanitizedCustomers = contacts.map((c) => ({
      name: (c.name as string | null) ?? null,
      phone: (c.phone as string | null) ?? "",
      email: (c.email as string | null) ?? null,
      company: (c.company as string | null) ?? null,
      workspace:
        (accountById.get(c.account_id as string)?.name as string | undefined) ??
        "Workspace",
      tags: tagsByContact.get(c.id as string) ?? [],
      createdAt: c.created_at as string,
    }));

    const pipelinesById = new Map(
      (pipelinesRes.data ?? []).map((p) => [p.id as string, p.name as string]),
    );
    const allStages = (stagesRes.data ?? []) as StageLite[];
    const stageById = new Map(allStages.map((s) => [s.id, s]));

    // Group stages per pipeline once and precompute probability & stage stats in O(stages + deals).
    const stagesByPipeline = new Map<string, StageLite[]>();
    for (const st of allStages) {
      const list = stagesByPipeline.get(st.pipeline_id) ?? [];
      list.push(st);
      stagesByPipeline.set(st.pipeline_id, list);
    }

    const stageProbabilityById = new Map<string, number>();
    for (const pipelineStages of stagesByPipeline.values()) {
      pipelineStages.sort((a, b) => a.position - b.position);
      for (const stage of pipelineStages) {
        stageProbabilityById.set(
          stage.id,
          computeStageProbability(stage, pipelineStages),
        );
      }
    }

    const deals = dealsRes.data ?? [];
    const activeDeals: typeof deals = [];
    const openDeals: typeof deals = [];
    const wonDeals: typeof deals = [];
    const lostDeals: typeof deals = [];

    let totalPipelineValue = 0;
    let wonRevenueValue = 0;
    let openDealsValue = 0;
    let weightedValue = 0;

    const stageStatsById = new Map<
      string,
      { dealCount: number; totalValue: number }
    >();

    for (const d of deals) {
      const val = Number(d.value || 0);
      if (d.status === "lost") {
        lostDeals.push(d);
        continue;
      }

      activeDeals.push(d);
      totalPipelineValue += val;

      const stageId = d.stage_id as string | null;
      if (stageId) {
        const stat = stageStatsById.get(stageId);
        if (stat) {
          stat.dealCount += 1;
          stat.totalValue += val;
        } else {
          stageStatsById.set(stageId, { dealCount: 1, totalValue: val });
        }
      }

      if (d.status === "won") {
        wonDeals.push(d);
        wonRevenueValue += val;
      } else {
        openDeals.push(d);
        openDealsValue += val;
        if (stageId) {
          weightedValue += val * (stageProbabilityById.get(stageId) ?? 0);
        }
      }
    }

    const avgDealSize =
      activeDeals.length > 0 ? totalPipelineValue / activeDeals.length : 0;

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const inThisMonth = (d: { updated_at?: string | null; created_at?: string | null }) => {
      const ts = d.updated_at ?? d.created_at;
      return ts ? new Date(ts) >= monthStart : false;
    };

    const wonThisMonth = wonDeals.filter(inThisMonth).length;
    const lostThisMonth = lostDeals.filter(inThisMonth).length;

    const stageBreakdown = allStages.map((s) => {
      const stats = stageStatsById.get(s.id);
      return {
        stageName: s.name,
        pipelineName: pipelinesById.get(s.pipeline_id) ?? "Pipeline",
        dealCount: stats?.dealCount ?? 0,
        totalValue: stats?.totalValue ?? 0,
      };
    });

    const financeDeals = deals.map((d) => {
      const contact = d.contact_id
        ? contactById.get(d.contact_id as string)
        : undefined;
      const stage = stageById.get(d.stage_id as string);
      return {
        title: (d.title as string) || "Untitled Deal",
        value: Number(d.value || 0),
        status: (d.status as "open" | "won" | "lost") ?? "open",
        stageName: stage?.name ?? "Stage",
        pipelineName: pipelinesById.get(d.pipeline_id as string) ?? "Pipeline",
        customerName:
          (contact?.name as string | null) ||
          (contact?.phone as string | null) ||
          "Customer",
        company: (contact?.company as string | null) ?? null,
        createdAt: d.created_at as string,
        updatedAt: (d.updated_at as string | null) ?? (d.created_at as string),
      };
    });

    const automations = automationsRes.data ?? [];

    return NextResponse.json({
      currency: defaultCurrency,
      summary: {
        totalCustomers: sanitizedCustomers.length,
        totalWorkspaces: accounts.length,
        totalConversations: conversationsCountRes.count ?? 0,
        totalMessages: messagesCountRes.count ?? 0,
        totalAutomations: automations.length,
        activeAutomations: automations.filter((a) => a.is_active).length,
        openDealsCount: openDeals.length,
        wonDealsCount: wonDeals.length,
        totalPipelineValue,
        wonRevenueValue,
      },
      customers: sanitizedCustomers,
      finance: {
        totalDeals: activeDeals.length,
        openDealsCount: openDeals.length,
        wonDealsCount: wonDeals.length,
        lostDealsCount: lostDeals.length,
        totalPipelineValue,
        openDealsValue,
        wonRevenueValue,
        avgDealSize,
        weightedValue,
        wonThisMonth,
        lostThisMonth,
        stageBreakdown,
        deals: financeDeals,
      },
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}
