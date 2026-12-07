export type SupabaseUser = {
  id: string;
  email?: string;
  user_metadata?: Record<string, unknown>;
};

export type SupabaseSession = {
  access_token: string;
  refresh_token: string;
  expires_in?: number;
  expires_at?: number;
  user: SupabaseUser;
};

type SupabaseAuthResponse = Partial<SupabaseSession> & { user: SupabaseUser; session?: SupabaseSession | null };

export type AuthInput = { email: string; password: string; fullName?: string; role?: string; department?: string };

function isValidHttpUrl(value: string): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

const rawSupabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
const rawSupabaseAnonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "").trim();

export const supabaseConfig = {
  url: isValidHttpUrl(rawSupabaseUrl) ? rawSupabaseUrl.replace(/\/$/, "") : "",
  anonKey: rawSupabaseAnonKey,
  profileId: (process.env.NEXT_PUBLIC_SUPABASE_PROFILE_ID ?? "").trim(),
};

export const hasSupabaseConfig = Boolean(supabaseConfig.url && supabaseConfig.anonKey);
const sessionKey = "intellilearn-supabase-session";
const demoRoleKey = "intellilearn-demo-role";
const accessCookieKey = "intellilearn-access-token";
const demoCookieKey = "intellilearn-demo-role";

export function getStoredSession(): SupabaseSession | null {
  if (typeof window === "undefined") return null;
  const stored = window.localStorage.getItem(sessionKey);
  if (!stored) return null;
  try { return JSON.parse(stored) as SupabaseSession; } catch { window.localStorage.removeItem(sessionKey); return null; }
}

export function storeSession(session: SupabaseSession) {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(demoRoleKey);
  document.cookie = `${demoCookieKey}=; Max-Age=0; Path=/; SameSite=Lax`;
  window.localStorage.setItem(sessionKey, JSON.stringify(session));
  document.cookie = `${accessCookieKey}=${encodeURIComponent(session.access_token)}; Path=/; SameSite=Lax`;
  window.dispatchEvent(new Event("supabase-session-changed"));
}

export function clearStoredSession() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(sessionKey);
  window.localStorage.removeItem(demoRoleKey);
  document.cookie = `${accessCookieKey}=; Max-Age=0; Path=/; SameSite=Lax`;
  document.cookie = `${demoCookieKey}=; Max-Age=0; Path=/; SameSite=Lax`;
  window.dispatchEvent(new Event("supabase-session-changed"));
}

export function getDemoRole() {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(demoRoleKey);
}

export function storeDemoRole(role: string) {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(sessionKey);
  document.cookie = `${accessCookieKey}=; Max-Age=0; Path=/; SameSite=Lax`;
  window.localStorage.setItem(demoRoleKey, role);
  document.cookie = `${demoCookieKey}=${encodeURIComponent(role)}; Path=/; SameSite=Lax`;
  window.dispatchEvent(new Event("supabase-session-changed"));
}

export async function supabaseAuthRequest<T>(path: string, body: Record<string, unknown>): Promise<T> {
  if (!hasSupabaseConfig) throw new Error("Supabase is not configured. Add the public project URL and anon key to the environment.");
  const response = await fetch(`${supabaseConfig.url}/auth/v1/${path}`, { method: "POST", headers: { apikey: supabaseConfig.anonKey, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!response.ok) {
    const error = await response.json().catch(() => null) as { msg?: string; error_description?: string; message?: string } | null;
    throw new Error(error?.error_description ?? error?.msg ?? error?.message ?? "Supabase authentication failed.");
  }
  const responseText = await response.text();
  return (responseText ? JSON.parse(responseText) : {}) as T;
}

export function getSiteOrigin(): string {
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin;
  }
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim().replace(/\/$/, "") || "http://localhost:3000";
}

export async function supabaseSignUp(input: AuthInput) {
  const emailRedirectTo = `${getSiteOrigin()}/auth/login`;
  return supabaseAuthRequest<SupabaseAuthResponse>(`signup?redirect_to=${encodeURIComponent(emailRedirectTo)}`, {
    email: input.email,
    password: input.password,
    data: {
      name: input.fullName,
      full_name: input.fullName,
      role: input.role,
      department: input.department,
    },
    options: {
      emailRedirectTo,
    },
  });
}

export async function supabaseSignIn(input: AuthInput) {
  return supabaseAuthRequest<SupabaseAuthResponse>("token?grant_type=password", { email: input.email, password: input.password });
}

export async function supabaseResetPassword(email: string) {
  const redirectTo = `${getSiteOrigin()}/auth/login`;
  return supabaseAuthRequest<{ message?: string }>(`recover?redirect_to=${encodeURIComponent(redirectTo)}`, {
    email,
    redirectTo,
  });
}

export async function supabaseRequest<T>(path: string, options: RequestInit = {}, accessToken?: string): Promise<T> {
  if (!hasSupabaseConfig) throw new Error("Supabase is not configured. Add the public project URL and anon key to the environment.");
  const session = getStoredSession();
  const response = await fetch(`${supabaseConfig.url}/rest/v1/${path}`, { ...options, headers: { apikey: supabaseConfig.anonKey, Authorization: `Bearer ${accessToken ?? session?.access_token ?? supabaseConfig.anonKey}`, "Content-Type": "application/json", ...(options.headers ?? {}) } });
  if (!response.ok) {
    const responseBody = await response.text().catch(() => "");
    let detail = responseBody;
    try {
      const parsed = JSON.parse(responseBody) as { message?: string; hint?: string; details?: string; code?: string };
      detail = parsed.message ?? parsed.details ?? parsed.hint ?? responseBody;
    } catch {
      // Keep plain-text response body when not JSON.
    }
    throw new Error(`Supabase request failed (${response.status}): ${detail || response.statusText}`);
  }
  if (response.status === 204) return undefined as T;
  const responseText = await response.text();
  return (responseText ? JSON.parse(responseText) : {}) as T;
}
