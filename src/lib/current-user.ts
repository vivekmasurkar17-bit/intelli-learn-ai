export type CurrentUser = { id?: string; name: string; full_name?: string; email: string; role: string; department?: string; avatar_url?: string | null };
const key = "intellilearn-current-user";
export function getCurrentUser(): CurrentUser | null { if (typeof window === "undefined") return null; try { const value = window.localStorage.getItem(key); return value ? JSON.parse(value) as CurrentUser : null; } catch { return null; } }
export function setCurrentUser(user: CurrentUser) { window.localStorage.setItem(key, JSON.stringify(user)); window.dispatchEvent(new Event("current-user-changed")); }
export function clearCurrentUser() { window.localStorage.removeItem(key); window.dispatchEvent(new Event("current-user-changed")); }
export function resetClientSession() { if (typeof window === "undefined") return; window.localStorage.clear(); document.cookie = "intellilearn-access-token=; Max-Age=0; Path=/; SameSite=Lax"; document.cookie = "intellilearn-demo-role=; Max-Age=0; Path=/; SameSite=Lax"; window.dispatchEvent(new Event("current-user-changed")); window.dispatchEvent(new Event("supabase-session-changed")); }
export function getInitials(name: string) { return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "U"; }
