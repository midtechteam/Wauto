import { NextResponse } from "next/server";
import { toErrorResponse } from "@/lib/auth/account";
import {
  createPlatformAdminServiceClient,
  requirePlatformAdmin,
} from "@/lib/auth/platform-admin-server";

export async function GET() {
  try {
    const { supabase, user, accountId } = await requirePlatformAdmin();
    const adminClient = createPlatformAdminServiceClient();

    const [
      configRes,
      automationsRes,
      flowsRes,
      templatesRes,
      logsRes,
      messagesRes,
    ] = await Promise.all([
      supabase
        .from("whatsapp_config")
        .select(
          "id, phone_number_id, waba_id, status, connected_at, registered_at, subscribed_apps_at, last_registration_error",
        )
        .eq("account_id", accountId)
        .maybeSingle(),
      supabase
        .from("automations")
        .select("id, name, description, trigger_type, is_active, created_at, updated_at")
        .eq("account_id", accountId)
        .order("created_at", { ascending: false }),
      supabase
        .from("flows")
        .select("id, name, is_active, updated_at")
        .eq("account_id", accountId)
        .order("updated_at", { ascending: false }),
      supabase
        .from("message_templates")
        .select(
          "id, name, category, language, header_type, header_content, body_text, footer_text, buttons, sample_values, status, created_at",
        )
        .eq("account_id", accountId)
        .order("created_at", { ascending: false }),
      adminClient
        .from("automation_logs")
        .select(
          "id, status, error, created_at, automation:automations(name), contact:contacts(name, phone)",
        )
        .eq("account_id", accountId)
        .order("created_at", { ascending: false })
        .limit(40),
      adminClient
        .from("messages")
        .select(
          "id, content_type, content_text, template_name, status, error_title, error_details, created_at, sender_type, conversation:conversations!inner(account_id)",
        )
        .eq("conversation.account_id", accountId)
        .in("sender_type", ["bot", "agent"])
        .order("created_at", { ascending: false })
        .limit(40),
    ]);

    const rawMessages = (messagesRes.data ?? []).map((m) => ({
      id: m.id,
      content_type: m.content_type,
      content_text: m.content_text,
      template_name: m.template_name,
      status: m.status,
      error_title: m.error_title,
      error_details: m.error_details,
      created_at: m.created_at,
      sender_type: m.sender_type,
    }));

    const deliverySummary = {
      total: rawMessages.length,
      delivered: rawMessages.filter(
        (m) => m.status === "delivered" || m.status === "read" || m.status === "sent",
      ).length,
      failed: rawMessages.filter((m) => m.status === "failed").length,
    };

    const automationEnabled =
      user.app_metadata?.whatsapp_automation_enabled !== false;

    return NextResponse.json({
      config: configRes.data ?? null,
      automationEnabled,
      automations: automationsRes.data ?? [],
      flows: flowsRes.data ?? [],
      templates: templatesRes.data ?? [],
      automationLogs: logsRes.data ?? [],
      recentMessages: rawMessages,
      deliverySummary,
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function POST(request: Request) {
  try {
    const { supabase, user, accountId } = await requirePlatformAdmin();
    const adminClient = createPlatformAdminServiceClient();
    const body = (await request.json().catch(() => null)) as {
      action?: string;
      enabled?: boolean;
      id?: string;
      is_active?: boolean;
    } | null;

    if (!body?.action) {
      return NextResponse.json({ error: "Missing action" }, { status: 400 });
    }

    if (body.action === "set_enabled") {
      const enabled = Boolean(body.enabled);
      const { error: metaErr } = await adminClient.auth.admin.updateUserById(
        user.id,
        {
          app_metadata: {
            ...(user.app_metadata ?? {}),
            role: "admin",
            whatsapp_automation_enabled: enabled,
          },
        },
      );
      if (metaErr) {
        return NextResponse.json({ error: metaErr.message }, { status: 500 });
      }

      if (!enabled) {
        await Promise.all([
          adminClient
            .from("automations")
            .update({ is_active: false })
            .eq("account_id", accountId),
          adminClient
            .from("flows")
            .update({ is_active: false })
            .eq("account_id", accountId),
        ]);
      }

      return NextResponse.json({ success: true, automationEnabled: enabled });
    }

    if (body.action === "start_all") {
      const { error: metaErr } = await adminClient.auth.admin.updateUserById(
        user.id,
        {
          app_metadata: {
            ...(user.app_metadata ?? {}),
            role: "admin",
            whatsapp_automation_enabled: true,
          },
        },
      );
      if (metaErr) {
        return NextResponse.json({ error: metaErr.message }, { status: 500 });
      }

      await adminClient
        .from("automations")
        .update({ is_active: true })
        .eq("account_id", accountId);

      return NextResponse.json({ success: true, automationEnabled: true });
    }

    if (body.action === "stop_all") {
      const { error: metaErr } = await adminClient.auth.admin.updateUserById(
        user.id,
        {
          app_metadata: {
            ...(user.app_metadata ?? {}),
            role: "admin",
            whatsapp_automation_enabled: false,
          },
        },
      );
      if (metaErr) {
        return NextResponse.json({ error: metaErr.message }, { status: 500 });
      }

      await Promise.all([
        adminClient
          .from("automations")
          .update({ is_active: false })
          .eq("account_id", accountId),
        adminClient
          .from("flows")
          .update({ is_active: false })
          .eq("account_id", accountId),
      ]);

      return NextResponse.json({ success: true, automationEnabled: false });
    }

    if (body.action === "toggle_automation" && body.id) {
      const nextActive = Boolean(body.is_active);
      const { error: updErr } = await adminClient
        .from("automations")
        .update({ is_active: nextActive })
        .eq("id", body.id)
        .eq("account_id", accountId);

      if (updErr) {
        return NextResponse.json({ error: updErr.message }, { status: 500 });
      }

      if (nextActive && user.app_metadata?.whatsapp_automation_enabled === false) {
        await adminClient.auth.admin.updateUserById(user.id, {
          app_metadata: {
            ...(user.app_metadata ?? {}),
            role: "admin",
            whatsapp_automation_enabled: true,
          },
        });
      }

      return NextResponse.json({ success: true, is_active: nextActive });
    }

    if (body.action === "disconnect") {
      const { error: delErr } = await supabase
        .from("whatsapp_config")
        .delete()
        .eq("account_id", accountId);
      if (delErr) {
        return NextResponse.json({ error: delErr.message }, { status: 500 });
      }
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
