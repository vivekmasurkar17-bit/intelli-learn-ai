"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Activity, CheckCircle2, Database, Download, Search, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  getAdminUsers,
  refreshAdminUsers,
  updateAdminUser,
  type AdminRole,
  type AdminUser,
} from "@/lib/admin-user-store";
import { hasSupabaseConfig, supabaseRequest } from "@/lib/supabase";

const card = "rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/30 md:p-6";

function Metric({
  label,
  value,
  detail,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  detail: string;
  icon: typeof Activity;
  tone: string;
}) {
  return (
    <div className={card}>
      <span className={`flex size-10 items-center justify-center rounded-xl ${tone}`}>
        <Icon className="size-5" />
      </span>
      <p className="mt-4 text-2xl font-bold">{value}</p>
      <p className="text-sm font-semibold text-slate-600">{label}</p>
      <p className="mt-2 text-xs font-bold text-emerald-600">{detail}</p>
    </div>
  );
}

function Overview() {
  const [users, setUsers] = useState<AdminUser[]>(getAdminUsers);
  useEffect(() => {
    void refreshAdminUsers().then(setUsers).catch(() => undefined);
    const sync = () => setUsers(getAdminUsers());
    window.addEventListener("admin-users-changed", sync);
    return () => window.removeEventListener("admin-users-changed", sync);
  }, []);
  const activeCount = users.filter((u) => u.status === "Active").length;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Platform operations</h1>
      <p className="text-sm text-slate-500">Executive analytics, health, and live user directory metrics.</p>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Registered Users" value={String(users.length)} detail="Live public.users" icon={UsersRound} tone="bg-blue-50 text-blue-600" />
        <Metric label="Active Accounts" value={String(activeCount)} detail="Status: Active" icon={Activity} tone="bg-violet-50 text-violet-600" />
        <Metric label="Roles Configured" value="5" detail="RBAC enforced" icon={Database} tone="bg-amber-50 text-amber-600" />
        <Metric label="Supabase Sync" value={hasSupabaseConfig ? "Connected" : "Unconfigured"} detail="Stage I Ready" icon={CheckCircle2} tone="bg-emerald-50 text-emerald-600" />
      </div>
    </div>
  );
}

function UserDirectory() {
  const [users, setUsers] = useState<AdminUser[]>(getAdminUsers);
  const [loading, setLoading] = useState(hasSupabaseConfig);
  const [q, setQ] = useState("");

  useEffect(() => {
    void refreshAdminUsers()
      .then((rows) => setUsers(rows))
      .catch((err) => toast.error(err instanceof Error ? err.message : "Unable to load users"))
      .finally(() => setLoading(false));
    const sync = () => setUsers(getAdminUsers());
    window.addEventListener("admin-users-changed", sync);
    return () => window.removeEventListener("admin-users-changed", sync);
  }, []);

  const rows = useMemo(
    () => users.filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(q.toLowerCase())),
    [users, q],
  );

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">User directory</h1>
      <p className="text-sm text-slate-500">Search, filter, and review all system accounts in `public.users`.</p>
      <section className={card}>
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-3 size-4 text-slate-400" />
          <input aria-label="Search users" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or email" className="h-10 w-full rounded-xl border pl-9 pr-3 text-sm" />
        </div>
        <div className="mt-5 space-y-2">
          {loading && <p className="text-sm text-slate-500">Loading users…</p>}
          {!loading && rows.length === 0 && (
            <p className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
              No users found yet. Registered accounts will appear here automatically.
            </p>
          )}
          {rows.map((u) => (
            <div key={u.email} className="flex flex-wrap items-center gap-3 rounded-xl border p-4">
              <div className="flex-1">
                <b>{u.name}</b>
                <span className="block text-xs text-slate-500">{u.email}{u.department ? ` · ${u.department}` : ""}</span>
              </div>
              <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">{u.role}</span>
              <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${u.status === "Active" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{u.status}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function RoleManagement() {
  const [users, setUsers] = useState<AdminUser[]>(getAdminUsers);
  const [loading, setLoading] = useState(hasSupabaseConfig);
  const [updatingEmail, setUpdatingEmail] = useState("");
  const [q, setQ] = useState("");

  useEffect(() => {
    void refreshAdminUsers()
      .then((rows) => setUsers(rows))
      .catch((err) => toast.error(err instanceof Error ? err.message : "Unable to load users"))
      .finally(() => setLoading(false));
    const sync = () => setUsers(getAdminUsers());
    window.addEventListener("admin-users-changed", sync);
    return () => window.removeEventListener("admin-users-changed", sync);
  }, []);

  const rows = users.filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(q.toLowerCase()));

  const handleUpdate = async (user: AdminUser, updates: Partial<Pick<AdminUser, "role" | "status">>) => {
    setUpdatingEmail(user.email);
    try {
      await updateAdminUser(user.email, updates);
      toast.success(`Updated ${user.name} successfully`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update user");
    } finally {
      setUpdatingEmail("");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Role management</h1>
        <p className="mt-2 text-sm text-slate-500">Configure role-based access control (RBAC) and account status in `public.users`.</p>
      </div>
      <section className={card}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold">User role & status assignments</h2>
            <p className="mt-1 text-sm text-slate-500">Live records from the Supabase `users` table.</p>
          </div>
          <input aria-label="Search role users" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search users" className="h-10 rounded-xl border px-3 text-sm" />
        </div>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b text-xs text-slate-400">
                <th className="pb-3">Name</th><th className="pb-3">Email</th><th className="pb-3">Role</th><th className="pb-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((user) => (
                <tr key={user.email} className="border-b border-slate-50">
                  <td className="py-4 font-semibold">{user.name}</td>
                  <td className="py-4 text-slate-500">{user.email}</td>
                  <td className="py-4">
                    <select
                      aria-label={`Role for ${user.name}`}
                      value={user.role}
                      disabled={updatingEmail === user.email}
                      onChange={(e) => void handleUpdate(user, { role: e.target.value as AdminRole })}
                      className="h-10 rounded-xl border px-3 text-sm"
                    >
                      <option>Student</option>
                      <option>Teacher</option>
                      <option>Recruiter</option>
                      <option>Placement Officer</option>
                      <option>Admin</option>
                    </select>
                  </td>
                  <td className="py-4">
                    <select
                      aria-label={`Status for ${user.name}`}
                      value={user.status}
                      disabled={updatingEmail === user.email}
                      onChange={(e) => void handleUpdate(user, { status: e.target.value as AdminUser["status"] })}
                      className="h-10 rounded-xl border px-3 text-sm"
                    >
                      <option>Active</option>
                      <option>Pending</option>
                      <option>Suspended</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {loading && <p className="p-6 text-center text-sm text-slate-500">Loading users…</p>}
          {!loading && rows.length === 0 && (
            <p className="p-6 text-center text-sm text-slate-500">No user accounts found in `public.users` yet.</p>
          )}
        </div>
      </section>
    </div>
  );
}

function Reports() {
  const [users, setUsers] = useState<AdminUser[]>(getAdminUsers);
  useEffect(() => {
    void refreshAdminUsers().then(setUsers).catch(() => undefined);
  }, []);
  const download = () => {
    const csv = ["Name,Email,Role,Status", ...users.map((u) => `"${u.name}","${u.email}","${u.role}","${u.status}"`)].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "users-audit-export.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Audit export downloaded successfully");
  };
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Reports & audit logs</h1>
      <p className="text-sm text-slate-500">Platform user summary and CSV export.</p>
      <section className={card}>
        <div className="flex flex-wrap justify-between gap-3">
          <div>
            <h2 className="font-bold">User directory snapshot</h2>
            <p className="mt-1 text-sm text-slate-500">{users.length} account(s) synced from Supabase.</p>
          </div>
          <Button onClick={download} className="rounded-xl bg-blue-500 text-white"><Download className="size-4" /> Download CSV</Button>
        </div>
      </section>
    </div>
  );
}

function SettingsView() {
  const [governance, setGovernance] = useState({ maintenance: false, registration: true, twoFactor: true, timeout: true });
  const [latency, setLatency] = useState<string | null>(null);
  const toggle = (key: keyof typeof governance) => setGovernance((s) => ({ ...s, [key]: !s[key] }));
  const test = async () => {
    const started = performance.now();
    if (!hasSupabaseConfig) {
      setLatency("Unconfigured");
      return toast.error("Supabase environment variables are not configured");
    }
    try {
      await supabaseRequest("users?select=email&limit=1");
      setLatency(`${Math.round(performance.now() - started)} ms`);
      toast.success("Supabase connection test passed");
    } catch (error) {
      setLatency("Unavailable");
      toast.error(error instanceof Error ? error.message : "Supabase connection failed");
    }
  };
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">System settings</h1>
      <div className="grid gap-6 md:grid-cols-2">
        <section className={card}>
          <h2 className="font-bold">Platform Governance</h2>
          {[["Maintenance Mode", "maintenance"], ["Public Registration", "registration"]].map(([label, key]) => (
            <button key={key} onClick={() => toggle(key as keyof typeof governance)} className="mt-4 flex w-full justify-between rounded-xl border p-4 text-left">
              <span className="text-sm font-semibold">{label}</span>
              <span className={`h-6 w-11 rounded-full p-1 ${governance[key as keyof typeof governance] ? "bg-emerald-500" : "bg-slate-200"}`}>
                <span className={`block size-4 rounded-full bg-white ${governance[key as keyof typeof governance] ? "ml-5" : ""}`} />
              </span>
            </button>
          ))}
        </section>
        <section className={card}>
          <h2 className="font-bold">Database Operations</h2>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Button onClick={test} variant="outline" className="rounded-xl">Test Supabase Connection</Button>
            {latency && <span className="text-sm font-bold text-emerald-600">Latency: {latency}</span>}
          </div>
        </section>
      </div>
    </div>
  );
}

export function AdminConsoleInteractive() {
  const [view, setView] = useState("admin-overview");
  useEffect(() => {
    const sync = () => {
      const hash = window.location.hash.slice(1);
      if (hash.startsWith("admin-")) setView(hash);
    };
    sync();
    window.addEventListener("workspace-view-changed", sync);
    return () => window.removeEventListener("workspace-view-changed", sync);
  }, []);
  if (view === "admin-users") return <UserDirectory />;
  if (view === "admin-roles") return <RoleManagement />;
  if (view === "admin-reports") return <Reports />;
  if (view === "admin-settings") return <SettingsView />;
  return <Overview />;
}
