"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bell,
  GitBranch,
  MessageSquare,
  Radio,
  Settings,
  Users,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useTotalUnread } from "@/hooks/use-total-unread";
import { useUnreadNotifications } from "@/hooks/use-unread-notifications";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface RecentThread {
  id: string;
  last_message_text: string | null;
  last_message_at: string | null;
  unread_count: number;
  status: string;
  contact: {
    name: string | null;
    phone: string;
  } | null;
}

const CUSTOMER_MODULES = [
  {
    href: "/inbox",
    title: "Inbox",
    description: "Reply to customer conversations and manage active threads.",
    icon: MessageSquare,
  },
  {
    href: "/contacts",
    title: "Contacts",
    description: "Browse customer profiles, tags, and custom details.",
    icon: Users,
  },
  {
    href: "/pipelines",
    title: "Pipelines",
    description: "Track deals and move opportunities through stages.",
    icon: GitBranch,
  },
  {
    href: "/broadcasts",
    title: "Broadcasts",
    description: "View and send approved WhatsApp campaign messages.",
    icon: Radio,
  },
  {
    href: "/notifications",
    title: "Notifications",
    description: "Stay updated on conversation assignments and alerts.",
    icon: Bell,
  },
  {
    href: "/settings",
    title: "Settings",
    description: "Update your profile, appearance, and workspace preferences.",
    icon: Settings,
  },
] as const;

export default function CustomerDashboardPage() {
  const router = useRouter();
  const { profile, accountId, isPlatformAdmin, loading } = useAuth();
  const totalUnread = useTotalUnread();
  const unreadNotifications = useUnreadNotifications();
  const [recentThreads, setRecentThreads] = useState<RecentThread[]>([]);
  const [threadsLoading, setThreadsLoading] = useState(true);

  useEffect(() => {
    if (!loading && isPlatformAdmin) {
      router.replace("/admin");
    }
  }, [loading, isPlatformAdmin, router]);

  useEffect(() => {
    if (!accountId || isPlatformAdmin) return;
    let cancelled = false;
    const supabase = createClient();

    (async () => {
      try {
        const { data } = await supabase
          .from("conversations")
          .select(
            "id, last_message_text, last_message_at, unread_count, status, contact:contacts(name, phone)",
          )
          .eq("account_id", accountId)
          .order("last_message_at", { ascending: false, nullsFirst: false })
          .limit(5);
        if (cancelled) return;
        const rows = (data ?? []).map((row) => ({
          id: row.id as string,
          last_message_text: row.last_message_text as string | null,
          last_message_at: row.last_message_at as string | null,
          unread_count: (row.unread_count as number) ?? 0,
          status: row.status as string,
          contact: Array.isArray(row.contact)
            ? ((row.contact[0] as { name: string | null; phone: string } | undefined) ??
              null)
            : (row.contact as { name: string | null; phone: string } | null),
        }));
        setRecentThreads(rows);
      } finally {
        if (!cancelled) setThreadsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [accountId, isPlatformAdmin]);

  if (isPlatformAdmin) return null;

  const firstName = profile?.full_name?.trim().split(/\s+/)[0] || null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            {firstName ? `Welcome back, ${firstName}` : "Workspace"}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Quick overview of your conversations, contacts, and daily CRM tools.
          </p>
        </div>
        <Link href="/inbox" className={buttonVariants({ size: "sm" })}>
          <MessageSquare className="size-4" />
          Open Inbox
          {totalUnread > 0 ? (
            <span className="ml-1 rounded-full bg-white/20 px-1.5 py-0.5 text-[10px] font-semibold">
              {totalUnread}
            </span>
          ) : null}
        </Link>
      </div>

      {/* Customer-facing summary stats (no customer IDs shown) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card size="sm" className="px-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Unread Conversations
            </span>
            <span className="flex size-7 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <MessageSquare className="size-3.5" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">
            {totalUnread}
          </p>
        </Card>
        <Card size="sm" className="px-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Unread Notifications
            </span>
            <span className="flex size-7 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <Bell className="size-3.5" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">
            {unreadNotifications}
          </p>
        </Card>
      </div>

      {/* Quick Workspace Modules */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CUSTOMER_MODULES.map((mod) => {
          const Icon = mod.icon;
          return (
            <Link key={mod.href} href={mod.href} className="group block">
              <Card className="h-full transition-all hover:border-primary/40 hover:shadow-md hover:shadow-primary/5">
                <CardHeader className="flex-row items-start gap-3 space-y-0">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary ring-1 ring-primary/20 transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    <Icon className="size-4.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <CardTitle className="flex items-center justify-between text-sm">
                      <span>{mod.title}</span>
                      <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                    </CardTitle>
                    <CardDescription className="mt-1 text-xs">
                      {mod.description}
                    </CardDescription>
                  </div>
                </CardHeader>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Recent Conversations (names/phones only, zero IDs displayed) */}
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Recent Conversations</CardTitle>
            <CardDescription>
              Latest customer threads in your workspace
            </CardDescription>
          </div>
          <Link
            href="/inbox"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            View all
          </Link>
        </CardHeader>
        <CardContent>
          {threadsLoading ? (
            <p className="py-4 text-sm text-muted-foreground">
              Loading recent conversations…
            </p>
          ) : recentThreads.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
              No conversations yet. Messages will appear here once customers
              reach out.
            </div>
          ) : (
            <div className="divide-y divide-border/70">
              {recentThreads.map((thread) => {
                const displayName =
                  thread.contact?.name || thread.contact?.phone || "Contact";
                return (
                  <Link
                    key={thread.id}
                    href={`/inbox?c=${encodeURIComponent(thread.id)}`}
                    className="flex items-center justify-between gap-3 py-3 transition-colors hover:bg-primary-soft/30 rounded-lg px-2 -mx-2"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">
                        {displayName}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {thread.last_message_text || "No message preview"}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {thread.unread_count > 0 ? (
                        <Badge>{thread.unread_count} unread</Badge>
                      ) : (
                        <Badge variant="outline">{thread.status}</Badge>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
