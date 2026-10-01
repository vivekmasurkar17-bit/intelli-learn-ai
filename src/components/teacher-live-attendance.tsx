"use client";

import { useEffect, useMemo, useState } from "react";
import { Clock3, QrCode, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useSupabaseQuery } from "@/hooks/use-supabase-query";
import type { StudentAnalyticsRecord } from "@/components/student-analytics-workspace";
import { getCurrentUser } from "@/lib/current-user";
import { getStoredSession, hasSupabaseConfig, supabaseRequest } from "@/lib/supabase";

type Session = { id: string; session_code: string; subject: string; expires_at: string };
type Log = { id: string; student_id: string; student_name: string; roll_number: string; marked_at: string };

export function TeacherLiveAttendance() {
  const metadata = getStoredSession()?.user.user_metadata ?? {};
  const user = getCurrentUser();
  const userId = user?.id ?? getStoredSession()?.user.id;
  const profile = useSupabaseQuery<Array<{ subject_name?: string; department?: string }>>(userId ? `users?id=eq.${encodeURIComponent(userId)}&select=subject_name,department&limit=1` : "", [], { enabled: !!userId && hasSupabaseConfig });
  const subject = String(metadata.subject_name ?? metadata.subjectName ?? profile.data[0]?.subject_name ?? profile.data[0]?.department ?? user?.department ?? "").trim();
  const rows = useSupabaseQuery<StudentAnalyticsRecord[]>(subject ? `student_analytics?subject_name=eq.${encodeURIComponent(subject)}&select=*&order=student_name.asc&limit=1000` : "", [], { enabled: !!subject && hasSupabaseConfig, intervalMs: 15000 });
  const [session, setSession] = useState<Session | null>(null);
  const [remaining, setRemaining] = useState(0);
  const [logs, setLogs] = useState<Log[]>([]);
  const [busyId, setBusyId] = useState("");
  const active = session && remaining > 0;
  useEffect(() => {
    const stored = localStorage.getItem("intellilearn-attendance-session");
    if (stored) { try { setSession(JSON.parse(stored) as Session); } catch { localStorage.removeItem("intellilearn-attendance-session"); } }
  }, []);
  useEffect(() => {
    if (!session) return;
    const tick = () => setRemaining(Math.max(0, new Date(session.expires_at).getTime() - Date.now()));
    tick(); const timer = window.setInterval(tick, 1000); return () => window.clearInterval(timer);
  }, [session]);
  useEffect(() => {
    if (!session || !hasSupabaseConfig) { setLogs([]); return; }
    let live = true;
    const load = async () => {
      const data = await supabaseRequest<Log[]>(`attendance_logs?session_id=eq.${encodeURIComponent(session.id)}&select=*&order=marked_at.desc`, {}).catch(() => []);
      if (live) setLogs(data);
    };
    void load(); const timer = window.setInterval(() => void load(), 3000);
    return () => { live = false; window.clearInterval(timer); };
  }, [session]);
  const marked = useMemo(() => new Set(logs.flatMap((log) => [log.roll_number, log.student_id, log.student_name].filter(Boolean))), [logs]);
  const generate = async () => {
    const code = `ATT-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
    const expires = new Date(Date.now() + 5 * 60_000).toISOString();
    let created: Session = { id: crypto.randomUUID(), session_code: code, subject, expires_at: expires };
    if (hasSupabaseConfig) {
      try { const result = await supabaseRequest<Session[]>("attendance_sessions", { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify({ session_code: code, subject, teacher_id: user?.id ?? getStoredSession()?.user.id, expires_at: expires }) }); if (result[0]) created = result[0]; }
      catch { toast.error("Could not create a live attendance session in Supabase."); return; }
    }
    localStorage.setItem("intellilearn-attendance-session", JSON.stringify(created)); setSession(created); setRemaining(300_000); setLogs([]); toast.success("Five-minute QR attendance session is live");
  };
  const toggle = async (student: StudentAnalyticsRecord) => {
    if (!session || !active) return toast.error("Start an active five-minute session first.");
    const id = student.roll_number || String(student.id ?? student.student_name);
    setBusyId(id);
    try {
      if (marked.has(id)) {
        await supabaseRequest(`attendance_logs?session_id=eq.${encodeURIComponent(session.id)}&student_id=eq.${encodeURIComponent(id)}`, { method: "DELETE", headers: { Prefer: "return=minimal" } });
        setLogs((current) => current.filter((log) => (log.roll_number || log.student_id) !== id));
      } else {
        const inserted = await supabaseRequest<Log[]>("attendance_logs", { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify({ session_id: session.id, student_id: id, student_name: student.student_name, roll_number: student.roll_number, subject, marked_at: new Date().toISOString(), status: "Present" }) });
        setLogs((current) => [...inserted, ...current]);
      }
    } catch { toast.error("Could not update attendance. Check attendance_logs policies/schema."); }
    finally { setBusyId(""); }
  };
  if (!subject) return <div className="rounded-2xl border border-slate-200 bg-white p-6"><h1 className="text-xl font-bold">Teacher attendance</h1><p className="mt-2 text-sm text-slate-600">No subject assigned to this profile.</p></div>;
  const clock = `${String(Math.floor(remaining / 60000)).padStart(2, "0")}:${String(Math.floor(remaining % 60000 / 1000)).padStart(2, "0")}`;
  return <div className="space-y-6"><header><p className="text-xs font-bold uppercase tracking-widest text-blue-600">{subject} · Attendance</p><h1 className="mt-2 text-3xl font-bold text-slate-950">Live QR attendance</h1><p className="mt-2 text-sm text-slate-500">A rotating five-minute attendance window with a live roster and manual attendance controls.</p></header><section className="grid gap-5 lg:grid-cols-[340px_1fr]"><div className="rounded-2xl border border-slate-200 bg-white p-5 text-center"><p className="flex items-center justify-center gap-2 font-bold text-slate-900"><QrCode className="size-5 text-blue-600" /> Class QR</p>{active && session ? <><img className="mx-auto mt-4 size-64 rounded-xl border border-slate-100" src={`https://api.qrserver.com/v1/create-qr-code/?size=280x280&data=${encodeURIComponent(session.session_code)}`} alt="Attendance QR code" /><p className="mt-2 font-mono text-xs text-slate-500">{session.session_code}</p></> : <div className="mx-auto mt-4 flex size-64 items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 text-sm text-slate-500">No active QR session</div>}<Button onClick={() => void generate()} className="mt-4 w-full rounded-xl bg-blue-600 text-white">{active ? "Regenerate 5-minute QR" : "Generate 5-minute QR"}</Button></div><div className="rounded-2xl bg-slate-950 p-6 text-white"><p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-blue-300"><Clock3 className="size-4" /> Session countdown</p><p className="mt-5 text-6xl font-bold tabular-nums">{active ? clock : "00:00"}</p><p className="mt-2 text-sm text-slate-400">{active ? "QR expires automatically when timer reaches zero." : "Generate a QR to begin taking attendance."}</p><div className="mt-6 rounded-xl bg-white/5 p-4"><p className="text-sm font-bold">{logs.length} students marked present</p><p className="mt-1 text-xs text-slate-400">Scanned attendance refreshes automatically.</p></div></div></section><section className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center justify-between"><div><h2 className="font-bold text-slate-900">Student roster · {subject}</h2><p className="mt-1 text-sm text-slate-500">Toggle attendance manually during the active session.</p></div><span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">{logs.length} present</span></div><div className="mt-4 divide-y divide-slate-100">{rows.data.map((student, index) => { const id = student.roll_number || String(student.id ?? student.student_name); const present = marked.has(id); return <div key={student.id ?? `${id}-${index}`} className="flex items-center gap-3 py-3"><span className={`flex size-9 items-center justify-center rounded-full ${present ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"}`}><UserCheck className="size-4" /></span><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-slate-900">{student.student_name}</p><p className="text-xs text-slate-500">{student.roll_number}</p></div><Button disabled={!active || busyId === id} onClick={() => void toggle(student)} variant={present ? "outline" : "default"} className="rounded-xl">{present ? "Present · Undo" : "Mark present"}</Button></div>; })}{!rows.data.length && <p className="py-8 text-center text-sm text-slate-500">{rows.loading ? "Loading subject roster…" : "No students found for this subject."}</p>}</div></section></div>;
}
