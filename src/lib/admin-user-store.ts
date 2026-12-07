import { hasSupabaseConfig, supabaseRequest } from "@/lib/supabase";
import { normalizeRole, toDisplayRole } from "@/lib/current-user";

export type AdminRole = "Student" | "Teacher" | "Recruiter" | "Placement Officer" | "Admin";
export type AdminUser = {
  id?: string;
  name: string;
  email: string;
  role: AdminRole;
  status: "Active" | "Suspended" | "Pending";
  department?: string;
};

const key = "intellilearn-admin-users";
const mockKey = "intellilearn-admin-mock-mode";
let requested = false;

type DbUserRow = {
  id?: string;
  name?: string;
  full_name?: string;
  email: string;
  role?: string | null;
  status?: string | null;
  department?: string | null;
};

const normalize = (row: DbUserRow): AdminUser => ({
  id: row.id,
  name: row.full_name || row.name || row.email.split("@")[0],
  email: row.email,
  role: toDisplayRole(row.role) as AdminRole,
  status: row.status === "Suspended" || row.status === "Pending" ? row.status : "Active",
  department: row.department || "",
});

function notify() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("admin-users-changed"));
  }
}

function setMockMode(value: boolean) {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(mockKey, String(value));
    notify();
  }
}

export function isAdminMockMode() {
  return typeof window !== "undefined" && window.localStorage.getItem(mockKey) === "true";
}

export async function refreshAdminUsers(): Promise<AdminUser[]> {
  if (!hasSupabaseConfig) {
    setMockMode(true);
    return [];
  }
  const rows = await supabaseRequest<DbUserRow[]>(
    "users?select=id,name,full_name,email,role,status,department&order=created_at.desc",
  );
  setMockMode(false);
  const normalized = rows.map(normalize);
  if (typeof window !== "undefined") {
    window.localStorage.setItem(key, JSON.stringify(normalized));
    notify();
  }
  return normalized;
}

export function getAdminUsers(): AdminUser[] {
  if (typeof window === "undefined") return [];
  if (!requested && hasSupabaseConfig) {
    requested = true;
    void refreshAdminUsers().catch(() => {
      setMockMode(true);
    });
  } else if (!hasSupabaseConfig) {
    setMockMode(true);
  }
  const stored = window.localStorage.getItem(key);
  if (!stored) return [];
  try {
    return JSON.parse(stored) as AdminUser[];
  } catch {
    window.localStorage.removeItem(key);
    return [];
  }
}

export async function updateAdminUser(
  email: string,
  updates: Partial<Pick<AdminUser, "role" | "status" | "department" | "name">>,
): Promise<void> {
  if (hasSupabaseConfig) {
    await supabaseRequest(`users?email=eq.${encodeURIComponent(email)}`, {
      method: "PATCH",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({
        ...(updates.role ? { role: normalizeRole(updates.role) } : {}),
        ...(updates.status ? { status: updates.status } : {}),
        ...(updates.department !== undefined ? { department: updates.department } : {}),
        ...(updates.name ? { name: updates.name, full_name: updates.name } : {}),
        updated_at: new Date().toISOString(),
      }),
    });
  }
  if (typeof window !== "undefined") {
    const current = getAdminUsers().map((u) => (u.email === email ? { ...u, ...updates } : u));
    window.localStorage.setItem(key, JSON.stringify(current));
    notify();
  }
}

export function setAdminUsers(users: AdminUser[]) {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(key, JSON.stringify(users));
    notify();
  }
  if (hasSupabaseConfig && !isAdminMockMode()) {
    void Promise.all(
      users.map((u) =>
        supabaseRequest(`users?email=eq.${encodeURIComponent(u.email)}`, {
          method: "PATCH",
          headers: { Prefer: "return=minimal" },
          body: JSON.stringify({
            name: u.name,
            full_name: u.name,
            email: u.email,
            role: normalizeRole(u.role),
            status: u.status,
            department: u.department,
          }),
        }).catch(() => undefined),
      ),
    );
  }
}
