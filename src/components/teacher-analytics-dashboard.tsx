"use client";

import { useMemo, useState } from "react";
import { BarChart3, BookOpen, CalendarDays, ClipboardCheck, UsersRound, Send } from "lucide-react";
import { toast } from "sonner";
import { useSupabaseQuery } from "@/hooks/use-supabase-query";
import { getCurrentUser } from "@/lib/current-user";
import { getStoredSession, hasSupabaseConfig, supabaseRequest } from "@/lib/supabase";
import type { StudentAnalyticsRecord } from "@/components/student-analytics-workspace";

const card = "rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm md:p-6";
export function getAssignedTeacherSubject() {
  const metadata = getStoredSession()?.user.user_metadata ?? {};
  return String(metadata.subject_name ?? metadata.subjectName ?? getCurrentUser()?.department ?? "").trim();
}

export function TeacherAnalyticsDashboard({ view }: { view: string }) {
  const teacher = getCurrentUser();
  const sessionUser = getStoredSession()?.user;
  const profileQuery = useSupabaseQuery<Array<{ subject_name?: string; department?: string }>>(teacher?.id || sessionUser?.id ? `users?id=eq.${encodeURIComponent(teacher?.id ?? sessionUser?.id ?? "")}&select=subject_name,department&limit=1` : "", [], { enabled: Boolean(teacher?.id || sessionUser?.id) && hasSupabaseConfig });
  const subject = (profileQuery.data[0]?.subject_name || profileQuery.data[0]?.department || getAssignedTeacherSubject()).trim();
  const query = useSupabaseQuery<StudentAnalyticsRecord[]>(subject ? `student_analytics?subject_name=eq.${encodeURIComponent(subject)}&select=*&order=student_name.asc&limit=1000` : "", [], { enabled: Boolean(subject) && hasSupabaseConfig, intervalMs: 15000 });
  const data = query.data;
  const [filter, setFilter] = useState("All students");
  const [selected, setSelected] = useState<string[]>([]);
  const averageMarks = data.length ? Math.round(data.reduce((sum, row) => sum + Number(row.marks_obtained || 0), 0) / data.length) : 0;
  const averageAttendance = data.length ? Math.round(data.reduce((sum, row) => sum + Number(row.attendance_pct || 0), 0) / data.length) : 0;
  const submitted = data.filter((row) => ["submitted", "graded"].includes(String(row.assignment_status).toLowerCase())).length;
  const groups = useMemo(() => data.length ? [{ name: subject, count: data.length, marks: averageMarks, attendance: averageAttendance }] : [], [data, subject, averageMarks, averageAttendance]);
  const students = filter === "Needs Focus" ? data.filter((row) => Number(row.marks_obtained) <= 50) : data;
  const share = async (row: StudentAnalyticsRecord) => {
    const title = window.prompt(`Study material title for ${row.student_name}`)?.trim();
    if (!title) return;
    const url = window.prompt("Paste a resource URL")?.trim();
    if (!url) return;
    try {
      await supabaseRequest("targeted_materials", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ student_id: row.roll_number, student_name: row.student_name, subject_name: subject, title, url, teacher_id: teacher?.id ?? sessionUser?.id }) });
      toast.success(`Shared with ${row.student_name}`);
    } catch { toast.error("Could not save the targeted material. Check the table columns and permissions."); }
  };
  const shareSelected = async () => {
    const rows = data.filter((row) => selected.includes(row.roll_number));
    for (const row of rows) await share(row);
    setSelected([]);
  };
  const heading = view === "overview" ? "Teaching overview" : view === "teacher-classes" ? "My classes" : view === "teacher-assignments" ? "Assignments" : view === "teacher-progress" ? "Student progress" : view === "teacher-attendance" ? "Attendance analytics" : "Student Performance & Focus";
  if (!subject) return <div className={card}><h1 className="text-2xl font-bold text-slate-900">{heading}</h1><p className="mt-2 text-sm text-slate-600">No subject assigned to this profile.</p></div>;
  if (view === "teacher-attendance") return <div className="space-y-5"><header><h1 className="text-2xl font-bold text-slate-900">{heading} · {subject}</h1><p className="mt-2 text-sm text-slate-500">Open attendance session tools below.</p></header><AttendanceAnalytics records={data} /></div>;
  return <div className="space-y-6 pb-10"><header><p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-blue-600"><BarChart3 className="size-4" /> Subject-scoped faculty analytics · {subject}</p><h1 className="text-2xl font-bold tracking-tight text-slate-950 md:text-3xl">{heading}</h1><p className="mt-2 text-sm text-slate-500">{query.loading ? "Refreshing records…" : `${data.length} records for ${subject}.`}</p></header>{query.error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">Unable to load student analytics: {query.error}</p>}{view === "overview" && <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[["Students", data.length, UsersRound], ["Average marks", `${averageMarks}%`, BarChart3], ["Average attendance", `${averageAttendance}%`, CalendarDays], ["Assignments submitted", `${submitted} / ${data.length}`, ClipboardCheck]].map(([label, value, Icon]) => { const MetricIcon = Icon as typeof UsersRound; return <div key={String(label)} className={card}><span className="flex size-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600"><MetricIcon className="size-5" /></span><p className="mt-5 text-2xl font-bold text-slate-950">{value}</p><p className="mt-1 text-sm font-semibold text-slate-600">{label}</p></div>; })}</div>}{view === "teacher-classes" ? <section className={card}><h2 className="flex items-center gap-2 text-base font-bold text-slate-900"><BookOpen className="size-4 text-blue-600" /> Active classrooms / blocks</h2><div className="mt-4 grid gap-3 md:grid-cols-2">{[{ room: "Block 302 - Lab A", schedule: "Mon & Wed · 9:00 AM" }, { room: "Lecture Hall 104", schedule: "Tue & Thu · 11:00 AM" }].map((room) => <article key={room.room} className="rounded-2xl border border-slate-100 bg-slate-50 p-4"><h3 className="font-bold text-slate-900">{room.room}</h3><p className="mt-2 text-sm text-slate-600">{subject}</p><p className="mt-1 text-xs text-slate-500">{room.schedule} · {data.length} students</p></article>)}</div></section> : view === "teacher-assignments" ? <section className={card}><h2 className="text-base font-bold text-slate-900">Assignment submission status · {subject}</h2><div className="mt-4 grid gap-3 sm:grid-cols-3">{[["Submitted / graded", submitted], ["Pending", data.filter((row) => ["pending", "late"].includes(String(row.assignment_status).toLowerCase())).length], ["Submission rate", `${data.length ? Math.round(submitted / data.length * 100) : 0}%`]].map(([label, value]) => <div key={String(label)} className="rounded-xl bg-blue-50 p-4"><p className="text-2xl font-bold text-blue-700">{value}</p><p className="text-xs font-semibold text-blue-800">{label}</p></div>)}</div><StudentTable records={data} /></section> : view === "teacher-progress" ? <section className={card}><h2 className="text-base font-bold text-slate-900">Student progress · {subject}</h2><p className="mt-2 text-sm text-slate-500">Class average {averageMarks}% · average attendance {averageAttendance}%</p><StudentTable records={data} /></section> : view === "teacher-performance" ? <section className={card}><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-base font-bold text-slate-900">Student Performance & Focus · {subject}</h2><p className="mt-1 text-sm text-slate-500">Review student marks and send targeted study support.</p></div><div className="flex gap-2"><select aria-label="Performance student filter" value={filter} onChange={(event) => setFilter(event.target.value)} className="h-10 rounded-xl border border-slate-200 px-3 text-sm"><option>All students</option><option>Needs Focus</option></select><button disabled={!selected.length} onClick={() => void shareSelected()} className="rounded-xl bg-blue-600 px-3 text-xs font-bold text-white disabled:opacity-50"><Send className="mr-1 inline size-3.5" /> Share with selected</button></div></div><div className="mt-4 overflow-x-auto"><table className="w-full min-w-[700px] text-left text-sm"><thead><tr className="border-b text-xs text-slate-500"><th className="p-3"><input type="checkbox" aria-label="Select all students" checked={students.length > 0 && selected.length === students.length} onChange={(event) => setSelected(event.target.checked ? students.map((row) => row.roll_number) : [])} /></th><th className="p-3">Student</th><th className="p-3">Marks</th><th className="p-3">Attendance</th><th className="p-3">Assignment</th><th className="p-3">Support</th></tr></thead><tbody>{students.map((row, index) => <tr key={row.id ?? `${row.roll_number}-${index}`} className="border-b border-slate-50"><td className="p-3"><input type="checkbox" checked={selected.includes(row.roll_number)} aria-label={`Select ${row.student_name}`} onChange={(event) => setSelected((current) => event.target.checked ? [...current, row.roll_number] : current.filter((id) => id !== row.roll_number))} /></td><td className="p-3 font-semibold">{row.student_name}<span className="ml-2 text-xs text-slate-400">{row.roll_number}</span></td><td className="p-3 font-bold">{row.marks_obtained}</td><td className="p-3">{row.attendance_pct}%</td><td className="p-3">{row.assignment_status}</td><td className="p-3"><button onClick={() => void share(row)} className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700">Share material</button></td></tr>)}</tbody></table></div></section> : <><section className={card}><h2 className="text-base font-bold text-slate-900">Cohort performance · {subject}</h2><div className="mt-4 grid gap-3 sm:grid-cols-2"><div className="rounded-xl bg-rose-50 p-4"><p className="text-2xl font-bold text-rose-700">{data.filter((row) => Number(row.marks_obtained) <= 50).length}</p><p className="text-xs font-bold text-rose-700">Needs focus · ≤50</p></div><div className="rounded-xl bg-emerald-50 p-4"><p className="text-2xl font-bold text-emerald-700">{averageMarks}%</p><p className="text-xs font-bold text-emerald-700">Class average</p></div></div></section><StudentTable records={data} /></>}{!data.length && !query.loading && <p className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">No records found for {subject}.</p>}</div>;
}

function StudentTable({ records }: { records: StudentAnalyticsRecord[] }) {
  return <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[700px] text-left text-sm"><thead><tr className="border-b text-xs text-slate-500"><th className="p-3">Student</th><th className="p-3">Roll number</th><th className="p-3">Marks</th><th className="p-3">Attendance</th><th className="p-3">Assignment status</th></tr></thead><tbody>{records.map((row, index) => <tr key={row.id ?? `${row.roll_number}-${index}`} className="border-b border-slate-50"><td className="p-3 font-semibold">{row.student_name}</td><td className="p-3 text-slate-500">{row.roll_number}</td><td className="p-3 font-bold">{row.marks_obtained}</td><td className="p-3">{row.attendance_pct}%</td><td className="p-3">{row.assignment_status}</td></tr>)}</tbody></table></div>;
}

function AttendanceAnalytics({ records }: { records: StudentAnalyticsRecord[] }) {
  return <section className={card}><h2 className="text-base font-bold text-slate-900">Attendance records</h2><p className="mt-2 text-sm text-slate-500">Student attendance percentages for the assigned subject.</p><StudentTable records={records} /></section>;
}

export { getAssignedTeacherSubject };