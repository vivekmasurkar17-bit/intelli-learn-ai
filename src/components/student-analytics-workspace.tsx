"use client";

import { useMemo, useState } from "react";
import { BarChart3, Search, UsersRound } from "lucide-react";
import { useSupabaseQuery } from "@/hooks/use-supabase-query";
import { useStudentData } from "@/hooks/use-student-data";
import { getStoredSession, hasSupabaseConfig, supabaseConfig } from "@/lib/supabase";

export type StudentAnalyticsRecord = {
  id?: string | number;
  student_id?: string;
  roll_number: string;
  student_name: string;
  subject_name: string;
  teacher_name: string;
  marks: number;
  attendance: number;
  status: string;
};

const card = "rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm";
const statusTone = (status: string) => status === "Top Performer" ? "bg-emerald-50 text-emerald-700" : status === "Needs Focus" ? "bg-rose-50 text-rose-700" : "bg-blue-50 text-blue-700";

function StudentAnalytics({ records, loading }: { records: StudentAnalyticsRecord[]; loading: boolean }) {
  const averageAttendance = records.length ? Math.round(records.reduce((sum, record) => sum + Number(record.attendance || 0), 0) / records.length) : 0;
  const averageMarks = records.length ? Math.round(records.reduce((sum, record) => sum + Number(record.marks || 0), 0) / records.length) : 0;
  return <div className="space-y-6"><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{[["Subjects tracked", records.length, "bg-blue-50 text-blue-600"], ["Personal attendance", `${averageAttendance}%`, "bg-violet-50 text-violet-600"], ["Average marks", `${averageMarks}`, "bg-amber-50 text-amber-600"]].map(([label, value, tone]) => <div key={String(label)} className={card}><span className={`flex size-10 items-center justify-center rounded-xl ${tone}`}><BarChart3 className="size-5" /></span><p className="mt-5 text-2xl font-bold text-slate-950">{value}</p><p className="mt-1 text-sm font-semibold text-slate-600">{label}</p></div>)}</div><section className={card}><h2 className="text-base font-bold text-slate-900">My subject performance</h2><p className="mt-1 text-sm text-slate-500">Only your marks, attendance, and performance status are shown here.</p><div className="mt-5 grid gap-3 md:grid-cols-2">{records.map((record, index) => <article key={record.id ?? `${record.subject_name}-${index}`} className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4"><div className="flex items-start justify-between gap-3"><div><h3 className="text-sm font-bold text-slate-900">{record.subject_name}</h3><p className="mt-1 text-xs text-slate-500">Teacher: {record.teacher_name}</p></div><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${statusTone(record.status)}`}>{record.status}</span></div><div className="mt-4 grid grid-cols-2 gap-3"><div><p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Marks</p><p className="mt-1 text-lg font-bold text-slate-900">{record.marks}%</p></div><div><p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Attendance</p><p className="mt-1 text-lg font-bold text-slate-900">{record.attendance}%</p></div></div><div className="mt-4 h-2 rounded-full bg-slate-200"><div className="h-full rounded-full bg-blue-500" style={{ width: `${Math.min(100, Number(record.marks))}%` }} /></div></article>)}{loading && !records.length && <p className="rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500">Loading your analytics…</p>}{!loading && !records.length && <p className="rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500">No personal analytics records are available yet.</p>}</div></section></div>;
}

function StudentMaterialsPanel() {
  const { materials } = useStudentData();
  if (!materials.length) return null;
  return <section className={card}><h2 className="text-base font-bold text-slate-900">Assigned study material</h2><p className="mt-1 text-sm text-slate-500">Materials assigned to your account.</p><div className="mt-4 grid gap-3 md:grid-cols-2">{materials.map((material, index) => <article key={String(material.id ?? index)} className="rounded-xl border border-slate-100 p-4"><p className="text-sm font-bold text-slate-900">{String(material.title ?? "Study material")}</p><p className="mt-1 text-xs text-slate-500">{String(material.subject ?? "Assigned subject")}</p>{material.resource_url && <a href={String(material.resource_url)} target="_blank" rel="noreferrer" className="mt-3 inline-block text-xs font-bold text-blue-600">Open material</a>}</article>)}</div></section>;
}

function TeacherAnalytics({ records, loading }: { records: StudentAnalyticsRecord[]; loading: boolean }) {
  const [search, setSearch] = useState("");
  const filtered = useMemo(() => records.filter((record) => `${record.student_name} ${record.roll_number}`.toLowerCase().includes(search.toLowerCase())), [records, search]);
  const averageAttendance = records.length ? Math.round(records.reduce((sum, record) => sum + Number(record.attendance || 0), 0) / records.length) : 0;
  const averageMarks = records.length ? Math.round(records.reduce((sum, record) => sum + Number(record.marks || 0), 0) / records.length) : 0;
  return <div className="space-y-6"><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[["Total Students", new Set(records.map((record) => record.student_id ?? record.roll_number)).size, "bg-blue-50 text-blue-600"], ["Average Attendance", `${averageAttendance}%`, "bg-violet-50 text-violet-600"], ["Average Marks", averageMarks, "bg-amber-50 text-amber-600"], ["Analytics Records", records.length, "bg-emerald-50 text-emerald-600"]].map(([label, value, tone]) => <div key={String(label)} className={card}><span className={`flex size-10 items-center justify-center rounded-xl ${tone}`}><UsersRound className="size-5" /></span><p className="mt-5 text-2xl font-bold text-slate-950">{value}</p><p className="mt-1 text-sm font-semibold text-slate-600">{label}</p></div>)}</div><section className={card}><div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end"><div><h2 className="text-base font-bold text-slate-900">Student records</h2><p className="mt-1 text-sm text-slate-500">Teacher and admin roster view.</p></div><label className="relative"><span className="sr-only">Search students</span><Search className="absolute left-3 top-3 size-4 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Name or roll number" className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none focus:border-blue-400 sm:w-56" /></label></div><div className="mt-5 overflow-x-auto"><table className="w-full min-w-[980px] text-left text-sm"><thead><tr className="border-b border-slate-100 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400"><th className="pb-3">Roll number</th><th className="pb-3">Student name</th><th className="pb-3">Subject</th><th className="pb-3">Teacher</th><th className="pb-3">Marks</th><th className="pb-3">Attendance</th><th className="pb-3">Status</th></tr></thead><tbody>{filtered.map((record, index) => <tr key={record.id ?? `${record.roll_number}-${record.subject_name}-${index}`} className="border-b border-slate-50 last:border-0"><td className="py-4 font-semibold text-slate-700">{record.roll_number}</td><td className="py-4 font-bold text-slate-900">{record.student_name}</td><td className="py-4 text-slate-600">{record.subject_name}</td><td className="py-4 text-slate-600">{record.teacher_name}</td><td className="py-4 font-bold text-slate-700">{record.marks}</td><td className="py-4 text-slate-700">{record.attendance}%</td><td className="py-4"><span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${statusTone(record.status)}`}>{record.status}</span></td></tr>)}</tbody></table>{loading && !records.length && <p className="p-8 text-center text-sm text-slate-500">Loading student analytics…</p>}{!loading && !filtered.length && <p className="p-8 text-center text-sm text-slate-500">No student records match this search.</p>}</div></section></div>;
}

export function StudentAnalyticsWorkspace({ teacherScoped = false }: { teacherScoped?: boolean }) {
  const session = getStoredSession();
  const studentData = useStudentData();
  const rosterPath = teacherScoped ? "student_analytics?select=id,student_id,roll_number,student_name,subject_name,teacher_name,marks,attendance,status&order=student_name.asc" : "";
  const query = useSupabaseQuery<StudentAnalyticsRecord[]>(rosterPath, [], { enabled: teacherScoped && hasSupabaseConfig, intervalMs: 15000 });
  const studentRows = studentData.analytics.length ? studentData.analytics : studentData.subjectMarks;
  const records = teacherScoped ? query.data : studentRows.map((row) => ({ id: row.id as string | number | undefined, student_id: String(row.student_id ?? ""), roll_number: String(row.roll_number ?? ""), student_name: String(row.student_name ?? ""), subject_name: String(row.subject_name ?? row.subject ?? ""), teacher_name: String(row.teacher_name ?? row.teacher ?? ""), marks: Number(row.marks ?? row.marks_obtained ?? row.score ?? 0), attendance: Number(row.attendance ?? row.attendance_pct ?? row.attendance_percentage ?? 0), status: String(row.status ?? "") }));
  return <div className="space-y-6 pb-10"><header><p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-blue-600"><BarChart3 className="size-4" /> Academic insights</p><h1 className="text-2xl font-bold tracking-tight text-slate-950 md:text-3xl">Student Analytics Workspace</h1><p className="mt-2 text-sm text-slate-500">{teacherScoped ? "Review student performance across your roster." : "Review your personal marks and attendance."}</p></header>{(teacherScoped ? query.error : studentData.error) && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">Unable to load student analytics: {teacherScoped ? query.error : studentData.error}</p>}{teacherScoped ? <TeacherAnalytics records={records} loading={query.loading} /> : <><StudentAnalytics records={records} loading={studentData.loading} /><StudentMaterialsPanel /></>}<p className="text-xs text-slate-400">Connected to {supabaseConfig.url ? new URL(supabaseConfig.url).host : "Supabase"} · public.student_analytics</p></div>;
}
