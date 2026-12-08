export type CanonicalRole = "student" | "teacher" | "placement_officer" | "recruiter" | "admin";
export type DisplayRole = "Student" | "Teacher" | "Placement Officer" | "Recruiter" | "Admin";

export type CurrentUser = {
  id?: string;
  name: string;
  full_name?: string;
  email: string;
  role: string;
  department?: string;
  avatar_url?: string | null;
};

const key = "intellilearn-current-user";

const roleRouteMap: Record<CanonicalRole, string> = {
  student: "/student",
  teacher: "/teacher",
  placement_officer: "/placement-officer",
  recruiter: "/recruiter",
  admin: "/admin",
};

const displayRoleMap: Record<CanonicalRole, DisplayRole> = {
  student: "Student",
  teacher: "Teacher",
  placement_officer: "Placement Officer",
  recruiter: "Recruiter",
  admin: "Admin",
};

export function normalizeRole(value: unknown): CanonicalRole {
  const normalized = String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

  if (normalized === "teacher" || normalized === "faculty") return "teacher";
  if (normalized === "placement_officer" || normalized === "officer" || normalized === "placement") {
    return "placement_officer";
  }
  if (normalized === "recruiter") return "recruiter";
  if (normalized === "admin" || normalized === "administrator" || normalized === "super_admin") {
    return "admin";
  }
  return "student";
}

export function toDisplayRole(value: unknown): DisplayRole {
  return displayRoleMap[normalizeRole(value)];
}

export function getRoleHomePath(role: unknown, hash?: string): string {
  const base = roleRouteMap[normalizeRole(role)];
  if (!hash) return base;
  return `${base}${hash.startsWith("#") ? hash : `#${hash}`}`;
}

export function isRouteAllowedForRole(pathname: string, role: unknown): boolean {
  const canonical = normalizeRole(role);
  if (pathname === "/student") return canonical === "student";
  if (pathname === "/teacher") return canonical === "teacher";
  if (pathname === "/placement-officer" || pathname === "/placement") {
    return canonical === "placement_officer" || canonical === "admin";
  }
  if (pathname === "/recruiter") return canonical === "recruiter";
  if (pathname === "/admin" || pathname === "/role-management") return canonical === "admin";
  if (pathname === "/learning-plan") return canonical === "student" || canonical === "admin";
  return true;
}

export function getCurrentUser(): CurrentUser | null {
  if (typeof window === "undefined") return null;
  try {
    const value = window.localStorage.getItem(key);
    return value ? (JSON.parse(value) as CurrentUser) : null;
  } catch {
    return null;
  }
}

export function setCurrentUser(user: CurrentUser) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(user));
  window.dispatchEvent(new Event("current-user-changed"));
}

export function clearCurrentUser() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(key);
  window.dispatchEvent(new Event("current-user-changed"));
}

export function resetClientSession() {
  if (typeof window === "undefined") return;
  window.localStorage.clear();
  document.cookie = "intellilearn-access-token=; Max-Age=0; Path=/; SameSite=Lax";
  document.cookie = "intellilearn-demo-role=; Max-Age=0; Path=/; SameSite=Lax";
  window.dispatchEvent(new Event("current-user-changed"));
  window.dispatchEvent(new Event("supabase-session-changed"));
}

export function splitFullName(name: string): { firstName: string; lastName: string } {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return {
    firstName: parts[0] ?? "",
    lastName: parts.slice(1).join(" "),
  };
}

export function getInitials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "U"
  );
}
