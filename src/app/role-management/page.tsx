"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import {
  getAdminUsers,
  refreshAdminUsers,
  updateAdminUser,
  type AdminRole,
  type AdminUser,
} from "@/lib/admin-user-store";
import { hasSupabaseConfig } from "@/lib/supabase";

export default function RoleManagementPage() {
  const [users, setUsers] = useState<AdminUser[]>(getAdminUsers);
  const [loading, setLoading] = useState(hasSupabaseConfig);
  const [updatingEmail, setUpdatingEmail] = useState("");

  useEffect(() => {
    void refreshAdminUsers()
      .then(setUsers)
      .catch((error) => toast.error(error instanceof Error ? error.message : "Unable to load users"))
      .finally(() => setLoading(false));
    const sync = () => setUsers(getAdminUsers());
    window.addEventListener("admin-users-changed", sync);
    return () => window.removeEventListener("admin-users-changed", sync);
  }, []);

  const handleUpdate = async (user: AdminUser, updates: Partial<Pick<AdminUser, "role" | "status">>) => {
    setUpdatingEmail(user.email);
    try {
      await updateAdminUser(user.email, updates);
      toast.success(`Updated ${user.name}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update user");
    } finally {
      setUpdatingEmail("");
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-7 md:px-10 md:py-10">
      <div className="mx-auto max-w-5xl">
        <Link href="/admin" className="inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-slate-900">
          <ArrowLeft className="size-4" /> Back to admin console
        </Link>
        <div className="mt-8">
          <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-blue-600">
            <ShieldCheck className="size-4" /> Access control
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-950">Role management</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">
            Manage user roles and account status directly in `public.users`.
          </p>
        </div>

        <section className="mt-8 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm md:p-6">
          {loading ? (
            <p className="py-8 text-center text-sm text-slate-500">Loading users from Supabase…</p>
          ) : users.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-sm text-slate-500">
              No users found in `public.users` yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-bold uppercase tracking-wide text-slate-400">
                    <th className="pb-3">Name</th>
                    <th className="pb-3">Email</th>
                    <th className="pb-3">Role</th>
                    <th className="pb-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.email} className="border-b border-slate-50 last:border-0">
                      <td className="py-4 font-semibold text-slate-900">{user.name}</td>
                      <td className="py-4 text-slate-500">{user.email}</td>
                      <td className="py-4">
                        <select
                          aria-label={`Role for ${user.name}`}
                          value={user.role}
                          disabled={updatingEmail === user.email}
                          onChange={(e) => void handleUpdate(user, { role: e.target.value as AdminRole })}
                          className="h-10 rounded-xl border border-slate-200 px-3 text-sm"
                        >
                          <option>Student</option>
                          <option>Teacher</option>
                          <option>Placement Officer</option>
                          <option>Recruiter</option>
                          <option>Admin</option>
                        </select>
                      </td>
                      <td className="py-4">
                        <select
                          aria-label={`Status for ${user.name}`}
                          value={user.status}
                          disabled={updatingEmail === user.email}
                          onChange={(e) => void handleUpdate(user, { status: e.target.value as AdminUser["status"] })}
                          className="h-10 rounded-xl border border-slate-200 px-3 text-sm"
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
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
