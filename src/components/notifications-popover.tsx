"use client";

import { useEffect, useState } from "react";
import { Bell, Check, X } from "lucide-react";
import { useSupabaseQuery } from "@/hooks/use-supabase-query";
import { useSupabaseRealtime } from "@/hooks/use-supabase-realtime";
import { RealtimeDashboardSync } from "@/components/realtime-dashboard-sync";
import { getStoredSession, supabaseRequest, type SupabaseSession } from "@/lib/supabase";
import type { AppNotification } from "@/lib/notifications";

export function NotificationsPopover() {
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState<SupabaseSession | null>(null);
  const [readIds, setReadIds] = useState<string[]>([]);
  useEffect(() => {
    const sync = () => setSession(getStoredSession());
    sync();
    window.addEventListener("supabase-session-changed", sync);
    window.addEventListener("current-user-changed", sync);
    return () => { window.removeEventListener("supabase-session-changed", sync); window.removeEventListener("current-user-changed", sync); };
  }, []);
  const userId = session?.user.id ?? "";
  const path = userId ? `notifications?user_id=eq.${encodeURIComponent(userId)}&is_read=eq.false&select=*&order=created_at.desc&limit=20` : "";
  const query = useSupabaseQuery<AppNotification[]>(path, [], { enabled: Boolean(userId), intervalMs: 10000 });
  const onRealtimeUpdate = () => { void query.refresh(); };
  useSupabaseRealtime(userId ? [{ table: "notifications", event: "INSERT", filter: `user_id=eq.${userId}` }, { table: "notifications", event: "UPDATE", filter: `user_id=eq.${userId}` }] : [], onRealtimeUpdate);
  const notifications = query.data.filter((notification) => !readIds.includes(notification.id));
  useEffect(() => {
    const refreshOnRealtime = (event: Event) => {
      const detail = (event as CustomEvent<{ table?: string }>).detail;
      if (detail?.table === "notifications") void query.refresh();
    };
    window.addEventListener("supabase-realtime-update", refreshOnRealtime);
    return () => window.removeEventListener("supabase-realtime-update", refreshOnRealtime);
  }, [query.refresh]);
  const markAsRead = async (notification: AppNotification) => {
    setReadIds((current) => [...current, notification.id]);
    if (userId) await supabaseRequest(`notifications?id=eq.${encodeURIComponent(notification.id)}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ is_read: true }) }).catch(() => undefined);
    query.refresh();
  };
  const markAllAsRead = async () => {
    const ids = notifications.map((notification) => notification.id);
    setReadIds((current) => [...current, ...ids]);
    if (userId && ids.length) await supabaseRequest(`notifications?user_id=eq.${encodeURIComponent(userId)}&is_read=eq.false`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ is_read: true }) }).catch(() => undefined);
    query.refresh();
  };
  return <div className="relative"><button type="button" aria-label="Notifications" aria-expanded={open} onClick={() => setOpen((current) => !current)} className="relative rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"><Bell className="size-[19px]" />{notifications.length > 0 && <span aria-label={`${notifications.length} unread notifications`} className="absolute -right-0.5 -top-0.5 flex min-w-4 items-center justify-center rounded-full bg-blue-500 px-1 py-0.5 text-[9px] font-bold leading-none text-white ring-2 ring-white">{notifications.length > 99 ? "99+" : notifications.length}</span>}</button>{open && <div role="dialog" aria-label="Notifications" className="absolute right-0 top-12 z-[100] w-[min(380px,calc(100vw-32px))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-950/20"><div className="flex items-start justify-between gap-4 border-b border-slate-100 px-4 py-4"><div><p className="text-sm font-bold text-slate-900">Notifications</p><p className="mt-1 text-xs text-slate-500">{notifications.length ? `${notifications.length} unread notification${notifications.length === 1 ? "" : "s"}` : "You are all caught up"}</p></div><div className="flex items-center gap-1"><button type="button" onClick={markAllAsRead} disabled={!notifications.length} className="rounded-lg px-2 py-1.5 text-[11px] font-bold text-blue-600 hover:bg-blue-50 disabled:cursor-default disabled:text-slate-300">Mark all as read</button><button type="button" aria-label="Close notifications" onClick={() => setOpen(false)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"><X className="size-4" /></button></div></div><div className="max-h-[360px] overflow-y-auto p-2">{notifications.length ? notifications.map((notification) => <div key={notification.id} className="flex items-start gap-3 rounded-xl p-3 transition hover:bg-slate-50"><span className="mt-1 flex size-2 shrink-0 rounded-full bg-blue-500" /><div className="min-w-0 flex-1"><p className="text-xs font-bold text-slate-800">{notification.title}</p><p className="mt-1 text-[11px] leading-5 text-slate-500">{notification.message}</p><div className="mt-2 flex items-center justify-between gap-3"><a href={notification.action_url || "/"} onClick={() => markAsRead(notification)} className="text-[11px] font-bold text-blue-600 hover:text-blue-700">Open related activity</a><button type="button" onClick={() => markAsRead(notification)} className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500 hover:text-slate-800"><Check className="size-3" /> Mark as Read</button></div></div></div>) : <p className="px-3 py-8 text-center text-sm text-slate-500">No unread notifications yet.</p>}</div></div>}</div>;
}
