export type AdminRole = "Student" | "Teacher" | "Recruiter" | "Placement Officer" | "Admin";
export type AdminUser = { name: string; email: string; role: AdminRole; status: "Active" | "Suspended" | "Pending" };

const storageKey = "intellilearn-admin-users";
const defaults: AdminUser[] = [
  { name: "Aarav Sharma", email: "aarav@university.edu", role: "Student", status: "Active" },
  { name: "Dr. Meera Iyer", email: "meera@university.edu", role: "Teacher", status: "Active" },
  { name: "Priya Nair", email: "priya@vertexlabs.com", role: "Recruiter", status: "Active" },
  { name: "Rohan Kapoor", email: "rohan@university.edu", role: "Placement Officer", status: "Active" },
  { name: "Anika Rao", email: "anika@university.edu", role: "Admin", status: "Active" },
];

export function getAdminUsers() {
  if (typeof window === "undefined") return defaults;
  const stored = window.localStorage.getItem(storageKey);
  if (!stored) return defaults;
  try { return JSON.parse(stored) as AdminUser[]; } catch { window.localStorage.removeItem(storageKey); return defaults; }
}

export function setAdminUsers(users: AdminUser[]) {
  window.localStorage.setItem(storageKey, JSON.stringify(users));
  window.dispatchEvent(new Event("admin-users-changed"));
}
