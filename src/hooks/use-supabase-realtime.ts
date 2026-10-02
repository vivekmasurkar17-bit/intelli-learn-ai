"use client";

import { useEffect, useRef } from "react";
import { getStoredSession, hasSupabaseConfig, supabaseConfig } from "@/lib/supabase";

type RealtimeTable = "assignments" | "assignment_submissions" | "targeted_materials" | "note_requests" | "notifications" | "profiles" | "student_analytics" | "student_subject_marks" | "attendance_assignments" | "test_marks" | "semesters";
type RealtimeEvent = "INSERT" | "UPDATE" | "DELETE" | "*";
type Listener = { table: RealtimeTable; event?: RealtimeEvent; filter?: string };

export function useSupabaseRealtime(listeners: Listener[], onChange: (table: RealtimeTable, payload: Record<string, unknown>) => void) {
  const callback = useRef(onChange);
  callback.current = onChange;
  const signature = listeners.map(({ table, event = "*", filter }) => `${table}:${event}:${filter ?? ""}`).join("|");
  useEffect(() => {
    if (!hasSupabaseConfig) return;
    let socket: WebSocket | null = null;
    let heartbeat: number | undefined;
    let retry: number | undefined;
    let stopped = false;
    let ref = 0;
    const join = () => {
      if (stopped) return;
      const session = getStoredSession();
      const endpoint = supabaseConfig.url.replace(/^http/, "ws").replace(/\/$/, "");
      socket = new WebSocket(`${endpoint}/realtime/v1/websocket?apikey=${encodeURIComponent(supabaseConfig.anonKey)}&vsn=1.0.0`);
      socket.onopen = () => {
        ref += 1;
        socket?.send(JSON.stringify({ topic: `realtime:dashboard-${session?.user.id ?? "anonymous"}`, event: "phx_join", payload: { config: { broadcast: { self: false }, presence: { key: "" }, postgres_changes: listeners.map(({ table, event = "*", filter }) => ({ event, schema: "public", table, ...(filter ? { filter } : {}) })) }, access_token: session?.access_token ?? supabaseConfig.anonKey }, ref: String(ref) }));
        heartbeat = window.setInterval(() => { if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ topic: "phoenix", event: "heartbeat", payload: {}, ref: String(++ref) })); }, 25000);
      };
      socket.onmessage = (message) => {
        const data = JSON.parse(String(message.data)) as { event?: string; payload?: { data?: { table?: string; schema?: string; [key: string]: unknown } } };
        const change = data.payload?.data;
        if (data.event === "postgres_changes" && change?.table) callback.current(change.table as RealtimeTable, change);
      };
      socket.onclose = () => {
        if (heartbeat) window.clearInterval(heartbeat);
        if (!stopped) retry = window.setTimeout(join, 3000);
      };
    };
    join();
    return () => {
      stopped = true;
      if (retry) window.clearTimeout(retry);
      if (heartbeat) window.clearInterval(heartbeat);
      if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ topic: `realtime:dashboard-${getStoredSession()?.user.id ?? "anonymous"}`, event: "phx_leave", payload: {}, ref: String(++ref) }));
      socket?.close();
    };
  }, [signature]);
}

export type { RealtimeTable };
