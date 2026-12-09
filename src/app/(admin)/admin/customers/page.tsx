"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Building2,
  Loader2,
  Mail,
  Phone,
  Search,
  Users,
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
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  fetchAdminOverview,
  getCachedAdminOverview,
} from "@/lib/admin/overview-client";

interface AdminCustomerRow {
  name: string | null;
  phone: string;
  email: string | null;
  company: string | null;
  workspace: string;
  tags: Array<{ name: string; color: string }>;
  createdAt: string;
}

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<AdminCustomerRow[]>(
    () =>
      getCachedAdminOverview<{ customers: AdminCustomerRow[] }>()?.customers ??
      [],
  );
  const [loading, setLoading] = useState(() => !getCachedAdminOverview());
  const [search, setSearch] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetchAdminOverview<{ customers: AdminCustomerRow[] }>(
      "Failed to load customers",
    )
      .then((body) => {
        if (!cancelled) setCustomers(body.customers ?? []);
      })
      .catch((err) => {
        if (!cancelled) {
          toast.error(
            err instanceof Error ? err.message : "Failed to load customers",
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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter((c) =>
      [c.name, c.phone, c.email, c.company, c.workspace]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q)),
    );
  }, [customers, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Customers
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Customer directory and management details across workspaces.
          </p>
        </div>
        <Link href="/contacts" className={buttonVariants({ size: "sm" })}>
          <Users className="size-4" />
          Manage in Contacts
        </Link>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Customer Records ({filtered.length})</CardTitle>
            <CardDescription>
              Names, phone numbers, companies, and tags (customer IDs hidden).
            </CardDescription>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, phone, email, company…"
              className="pl-9"
            />
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex h-48 items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-5 animate-spin text-primary" />
              Loading customer records…
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
              {search.trim()
                ? "No customers match your search."
                : "No customer records found yet."}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Company</TableHead>
                  <TableHead>Tags</TableHead>
                  <TableHead>Workspace</TableHead>
                  <TableHead>Added</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((c, idx) => (
                  <TableRow key={`${c.phone}-${idx}`}>
                    <TableCell className="font-medium text-foreground">
                      {c.name || "Unnamed Contact"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <Phone className="size-3.5 text-primary/70" />
                        {c.phone || "—"}
                      </span>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {c.email ? (
                        <span className="inline-flex items-center gap-1.5">
                          <Mail className="size-3.5 text-primary/70" />
                          {c.email}
                        </span>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {c.company || "—"}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {c.tags.length > 0 ? (
                          c.tags.map((tag, tagIdx) => (
                            <Badge key={`${tag.name}-${tagIdx}`} variant="secondary">
                              {tag.name}
                            </Badge>
                          ))
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="gap-1">
                        <Building2 className="size-3" />
                        {c.workspace}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(c.createdAt).toLocaleDateString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
