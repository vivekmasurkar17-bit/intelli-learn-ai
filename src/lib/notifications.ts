import { hasSupabaseConfig, supabaseRequest } from "@/lib/supabase";

export type AppNotification = {
  id: string;
  user_id: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
  action_url?: string | null;
};

export async function createNotification(input: { userId: string; title: string; message: string; actionUrl?: string }) {
  if (!hasSupabaseConfig || !input.userId) return;
  await supabaseRequest("notifications", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ user_id: input.userId, title: input.title, message: input.message, is_read: false, action_url: input.actionUrl ?? "/" }) });
}
