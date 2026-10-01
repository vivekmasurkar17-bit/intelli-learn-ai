"use client";

import { useMemo, useState } from "react";
import { BarChart3, BookOpen, CalendarDays, ClipboardCheck, Send, UsersRound } from "lucide-react";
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
  const metadata = getStoredSession()?.user.user_metadata ?? {};
  const subject = String(metadata.subject_name ?? metadata.subjectName ?? metadata.subject ?? "").trim();
  const department = String(metadata.department ?? teacher?.department ?? "").trim();
  const assignedSubjects = [subject, ...(Array.isArray(metadata.assigned_subjects) ? metadata.assigned_subjects.map(String) : []), ...(Array.isArray(metadata.subjects_taught) ? metadata.subjects_taught.map(String) : [])].map((value) => value.trim()).filter(Boolean);
  const query = useSupabaseQuery<StudentAnalyticsRecord[]>("student_analytics?select=*&order=student_name.asc&limit=1000", [], { enabled: hasSupabaseConfig, intervalMs: 15000 });
  const allRecords = query.data;
  const matches = allRecords.filter((row) => assignedSubjects.some((value) => row.subject_name?.trim().toLowerCase() === value.toLowerCase()) || Boolean(department) && row.department?.trim().toLowerCase() === department.toLowerCase());
  const data = matches.length ? matches : allRecords;
  const scopeLabel = assignedSubjects.join(", ") || department || "all available subjects";
  const [filter, setFilter] = useState("All students");
  const [selected, setSelected] = useState<string[]>([]);
  const averageMarks = data.length ? Math.round(data.reduce((sum, row) => sum + Number(row.marks_obtained || 0), 0) / data.length) : 0;
  const averageAttendance = data.length ? Math.round(data.reduce((sum, row) => sum + Number(row.attendance_pct || 0), 0) / data.length) : 0;
  const submitted = data.filter((row) => ["submitted", "graded"].includes(String(row.assignment_status).toLowerCase())).length;
  const students = filter === "Needs Focus" ? data.filter((row) => Number(row.marks_obtained) <= 50) : data;
  const share = async (row: StudentAnalyticsRecord) => {
    const title = window.prompt(`Study material title for ${row.student_name}`)?.trim();
    if (!title) return;
    const url = window.prompt("Paste a resource URL")?.trim();
    if (!url) return;
    try {
      await supabaseRequest("targeted_materials", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ student_id: row.roll_number, student_name: row.student_name, subject_name: row.subject_name, title, url, teacher_id: teacher?.id ?? getStoredSession()?.user.id }) });
      toast.success(`Shared with ${row.student_name}`);
    } catch { toast.error("Could not save the targeted material. Check the table columns and permissions."); }
  };
  const shareSelected = async () => {
    for (const row of data.filter((record) => selected.includes(record.roll_number))) await share(row);
    setSelected([]);
  };
  const heading = view === "overview" ? "Teaching overview" : view === "teacher-classes" ? "My classes" : view === "teacher-assignments" ? "Assignments" : view === "teacher-progress" ? "Student progress" : view === "teacher-attendance" ? "Attendance analytics" : "Student Performance & Focus";
  const groups = useMemo(() => [...new Set(data.map((row) => row.subject_name))].map((name) => {
    const rows = data.filter((row) => row.subject_name === name);
    return { name, count: rows.length, marks: Math.round(rows.reduce((sum, row) => sum + Number(row.marks_obtained || 0), 0) / rows.length), attendance: Math.round(rows.reduce((sum, row) => sum + Number(row.attendance_pct || 0), 0) / rows.length) };
  }), [data]);

  return <div className="space-y-6 pb-10"><header><p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-blue-600"><BarChart3 className="size-4" /> Subject-scoped faculty analytics · {scopeLabel}</p><h1 className="text-2xl font-bold tracking-tight text-slate-950 md:text-3xl">{heading}</h1><p className="mt-2 text-sm text-slate-500">{query.loading ? "Refreshing records…" : `${data.length} records shown.`}</p></header>{query.error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">Unable to load student analytics: {query.error}</p>}
    {view === "overview" && <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[["Students", data.length, UsersRound], ["Average marks", `${averageMarks}%`, BarChart3], ["Average attendance", `${averageAttendance}%`, CalendarDays], ["Assignments submitted", `${submitted} / ${data.length}`, ClipboardCheck]].map(([label, value, Icon]) => { const MetricIcon = Icon as typeof UsersRound; return <div key={String(label)} className={card}><span className="flex size-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600"><MetricIcon className="size-5" /></span><p className="mt-5 text-2xl font-bold text-slate-950">{value}</p><p className="mt-1 text-sm font-semibold text-slate-600">{label}</p></div>; })}</div>}
    {view === "teacher-classes" && <section className={card}><h2 className="flex items-center gap-2 text-base font-bold text-slate-900"><BookOpen className="size-4 text-blue-600" /> Active classrooms / blocks</h2><div className="mt-4 grid gap-3 md:grid-cols-2">{[{ room: "Block 302 - Lab A", schedule: "Mon & Wed · 9:00 AM" }, { room: "Lecture Hall 104", schedule: "Tue & Thu · 11:00 AM" }].map((room) => <article key={room.room} className="rounded-2xl border border-slate-100 bg-slate-50 p-4"><h3 className="font-bold text-slate-900">{room.room}</h3><p className="mt-2 text-sm text-slate-600">{groups.map((group) => group.name).join(", ") || scopeLabel}</p><p className="mt-1 text-xs text-slate-500">{room.schedule} · {data.length} students</p></article>)}</div></section>}
    {view === "teacher-assignments" && <section className={card}><h2 className="text-base font-bold text-slate-900">Assignment submission status · {scopeLabel}</h2><div className="mt-4 grid gap-3 sm:grid-cols-3">{[["Submitted / graded", submitted], ["Pending", data.filter((row) => ["pending", "late"].includes(String(row.assignment_status).toLowerCase())).length], ["Submission rate", `${data.length ? Math.round(submitted / data.length * 100) : 0}%`]].map(([label, value]) => <div key={String(label)} className="rounded-xl bg-blue-50 p-4"><p className="text-2xl font-bold text-blue-700">{value}</p><p className="text-xs font-semibold text-blue-800">{label}</p></div>)}</div><StudentTable records={data} /></section>}
    {view === "teacher-progress" && <section className={card}><h2 className="text-base font-bold text-slate-900">Student progress · {scopeLabel}</h2><p className="mt-2 text-sm text-slate-500">Class average {averageMarks}% · average attendance {averageAttendance}%</p><StudentTable records={data} /></section>}
    {view === "teacher-attendance" && <section className={card}><h2 className="text-base font-bold text-slate-900">Attendance records</h2><StudentTable records={data} /></section>}
    {view === "teacher-performance" && <section className={card}><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-base font-bold text-slate-900">Student Performance & Focus</h2><p className="mt-1 text-sm text-slate-500">Filter and share study material with selected learners.</p></div><div className="flex gap-2"><select aria-label="Performance student filter" value={filter} onChange={(event) => setFilter(event.target.value)} className="h-10 rounded-xl border border-slate-200 px-3 text-sm"><option>All students</option><option>Needs Focus</option></select><button disabled={!selected.length} onClick={() => void shareSelected()} className="rounded-xl bg-blue-600 px-3 text-xs font-bold text-white disabled:opacity-50"><Send className="mr-1 inline size-3.5" /> Share with selected</button></div></div><div className="mt-4 overflow-x-auto"><table className="w-full min-w-[700px] text-left text-sm"><thead><tr className="border-b text-xs text-slate-500"><th className="p-3"><input type="checkbox" aria-label="Select all students" checked={students.length > 0 && selected.length === students.length} onChange={(event) => setSelected(event.target.checked ? students.map((row) => row.roll_number) : [])} /></th><th className="p-3">Student</th><th className="p-3">Subject</th><th className="p-3">Marks</th><th className="p-3">Attendance</th><th className="p-3">Assignment</th><th className="p-3">Support</th></tr></thead><tbody>{students.map((row, index) => <tr key={row.id ?? `${row.roll_number}-${index}`} className="border-b border-slate-50"><td className="p-3"><input type="checkbox" checked={selected.includes(row.roll_number)} aria-label={`Select ${row.student_name}`} onChange={(event) => setSelected((current) => event.target.checked ? [...current, row.roll_number] : current.filter((id) => id !== row.roll_number))} /></td><td className="p-3 font-semibold">{row.student_name}<span className="ml-2 text-xs text-slate-400">{row.roll_number}</span></td><td className="p-3">{row.subject_name}</td><td className="p-3 font-bold">{row.marks_obtained}</td><td className="p-3">{row.attendance_pct}%</td><td className="p-3">{row.assignment_status}</td><td className="p-3"><button onClick={() => void share(row)} className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700">Share material</button></td></tr>)}</tbody></table></div></section>}
    {view !== "overview" && view !== "teacher-classes" && view !== "teacher-assignments" && view !== "teacher-progress" && view !== "teacher-attendance" && view !== "teacher-performance" && <section className={card}><h2 className="font-bold text-slate-900">Cohort performance</h2><div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{groups.map((group) => <article key={group.name} className="rounded-xl border border-slate-100 p-4"><p className="font-bold">{group.name}</p><p className="mt-2 text-xs text-slate-500">{group.count} records · Avg marks {group.marks}% · Attendance {group.attendance}%</p></article>)}</div><StudentTable records={data} /></section>}
    {!data.length && !query.loading && <p className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">No analytics records are currently available.</p>}
  </div>;
}

function StudentTable({ records }: { records: StudentAnalyticsRecord[] }) {
  return <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[700px] text-left text-sm"><thead><tr className="border-b text-xs text-slate-500"><th className="p-3">Student</th><th className="p-3">Roll number</th><th className="p-3">Subject</th><th className="p-3">Marks</th><th className="p-3">Attendance</th><th className="p-3">Assignment status</th></tr></thead><tbody>{records.map((row, index) => <tr key={row.id ?? `${row.roll_number}-${index}`} className="border-b border-slate-50"><td className="p-3 font-semibold">{row.student_name}</td><td className="p-3 text-slate-500">{row.roll_number}</td><td className="p-3">{row.subject_name}</td><td className="p-3 font-bold">{row.marks_obtained}</td><td className="p-3">{row.attendance_pct}%</td><td className="p-3">{row.assignment_status}</td></tr>)}</tbody></table></div>;
}
