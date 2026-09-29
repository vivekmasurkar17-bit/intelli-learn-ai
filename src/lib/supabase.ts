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

export const supabaseConfig = {
  url: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  profileId: process.env.NEXT_PUBLIC_SUPABASE_PROFILE_ID ?? "",
};

export const hasSupabaseConfig = Boolean(supabaseConfig.url && supabaseConfig.anonKey);
const sessionKey = "intellilearn-supabase-session";

export function getStoredSession(): SupabaseSession | null {
  if (typeof window === "undefined") return null;
  const stored = window.localStorage.getItem(sessionKey);
  if (!stored) return null;
  try { return JSON.parse(stored) as SupabaseSession; } catch { window.localStorage.removeItem(sessionKey); return null; }
}

export function storeSession(session: SupabaseSession) {
  window.localStorage.setItem(sessionKey, JSON.stringify(session));
  window.dispatchEvent(new Event("supabase-session-changed"));
}

export function clearStoredSession() {
  window.localStorage.removeItem(sessionKey);
  window.dispatchEvent(new Event("supabase-session-changed"));
}

export async function supabaseAuthRequest<T>(path: string, body: Record<string, unknown>): Promise<T> {
  if (!hasSupabaseConfig) throw new Error("Supabase is not configured. Add the public project URL and anon key to the environment.");
  const response = await fetch(`${supabaseConfig.url}/auth/v1/${path}`, { method: "POST", headers: { apikey: supabaseConfig.anonKey, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!response.ok) {
    const error = await response.json().catch(() => null) as { msg?: string; error_description?: string; message?: string } | null;
    throw new Error(error?.error_description ?? error?.msg ?? error?.message ?? "Supabase authentication failed.");
  }
  return response.json() as Promise<T>;
}

export async function supabaseSignUp(input: AuthInput) {
  return supabaseAuthRequest<SupabaseAuthResponse>("signup", { email: input.email, password: input.password, data: { full_name: input.fullName, role: input.role, department: input.department } });
}

export async function supabaseSignIn(input: AuthInput) {
  return supabaseAuthRequest<SupabaseAuthResponse>("token?grant_type=password", { email: input.email, password: input.password });
}

export async function supabaseResetPassword(email: string) {
  return supabaseAuthRequest<{ message?: string }>("recover", { email });
}

export async function supabaseRequest<T>(path: string, options: RequestInit = {}, accessToken?: string): Promise<T> {
  if (!hasSupabaseConfig) throw new Error("Supabase is not configured. Add the public project URL and anon key to the environment.");
  const session = getStoredSession();
  const response = await fetch(`${supabaseConfig.url}/rest/v1/${path}`, { ...options, headers: { apikey: supabaseConfig.anonKey, Authorization: `Bearer ${accessToken ?? session?.access_token ?? supabaseConfig.anonKey}`, "Content-Type": "application/json", ...(options.headers ?? {}) } });
  if (!response.ok) throw new Error(`Supabase request failed with status ${response.status}.`);
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
