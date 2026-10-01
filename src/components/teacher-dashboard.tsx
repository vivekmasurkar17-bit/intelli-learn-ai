"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ArrowUpRight, BookOpen, ClipboardCheck, GraduationCap, UserCheck, UsersRound, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSupabaseQuery } from "@/hooks/use-supabase-query";
import { hasSupabaseConfig } from "@/lib/supabase";
import type { StudentAnalyticsRecord } from "@/lib/student-analytics";

const cardClass = "rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/30 md:p-6";

type AttendanceStudent = {
  name: string;
  className: string;
  attendance: string;
  status: "On track" | "Needs attention";
};

const gradingItems = ["SQL joins and normalization", "React state patterns", "ML model evaluation"];
const subjects = [
  { name: "Data Structures", progress: 78, color: "bg-blue-500" },
  { name: "Database Systems", progress: 64, color: "bg-violet-500" },
  { name: "Machine Learning", progress: 51, color: "bg-amber-500" },
  { name: "Web Engineering", progress: 86, color: "bg-emerald-500" },
];

function StatCard({ label, value, detail, icon: Icon, tone = "blue" }: { label: string; value: string; detail: string; icon: typeof BookOpen; tone?: "blue" | "violet" | "amber" | "emerald" }) {
  const tones = {
    blue: "bg-blue-50 text-blue-600",
    violet: "bg-violet-50 text-violet-600",
    amber: "bg-amber-50 text-amber-600",
    emerald: "bg-emerald-50 text-emerald-600",
  };

  return <div className={cardClass}><div className="flex items-start justify-between"><span className={`flex size-10 items-center justify-center rounded-xl ${tones[tone]}`}><Icon className="size-5" /></span><ArrowUpRight className="size-4 text-slate-300" /></div><p className="mt-5 text-2xl font-bold tracking-tight text-slate-950">{value}</p><p className="mt-1 text-sm font-semibold text-slate-600">{label}</p><p className="mt-2 text-xs font-medium text-emerald-600">{detail}</p></div>;
}

function SectionTitle({ title, caption, action, onAction }: { title: string; caption: string; action?: string; onAction?: () => void }) {
  return <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-base font-bold text-slate-900">{title}</h2><p className="mt-1 text-sm text-slate-500">{caption}</p></div>{action && <button type="button" onClick={onAction} className="flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-700">{action}<ArrowUpRight className="size-3.5" /></button>}</div>;
}

function csvValue(value: string) {
  return `"${value.replace(/"/g, '""')}"`;
}

export function TeacherDashboard() {
  const [reviewing, setReviewing] = useState<string | null>(null);
  const [panel, setPanel] = useState<"gradebook" | "analytics" | null>(null);
  const [graded, setGraded] = useState<Record<string, string>>({});
  const [messageStudent, setMessageStudent] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const analytics = useSupabaseQuery<StudentAnalyticsRecord[]>("student_analytics?select=id,roll_number,student_name,subject_name,teacher_name,marks,attendance,status", [], { enabled: hasSupabaseConfig, intervalMs: 15000 });
  const attendanceStudents: AttendanceStudent[] = analytics.data.map((record) => ({ name: record.student_name, className: record.subject_name, attendance: `${Number(record.attendance)}%`, status: Number(record.attendance) < 75 ? "Needs attention" : "On track" }));

  const saveGrade = (grade: string) => {
    if (!reviewing) return;
    setGraded((current) => ({ ...current, [reviewing]: grade }));
    setReviewing(null);
    toast.success(`Grade saved for ${reviewing}`);
  };

  const exportAttendance = () => {
    toast("Exporting CSV report...", { duration: 1800 });
    const headers = ["Student", "Class", "Attendance", "Status"];
    const rows = attendanceStudents.map((student) => [student.name, student.className, student.attendance, student.status]);
    const csv = [headers, ...rows].map((row) => row.map(csvValue).join(",")).join("\r\n");
    const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "student_attendance_report.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  const openMessage = (studentName: string) => {
    setMessageStudent(studentName);
    setMessage("");
  };

  const sendMessage = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!messageStudent || !message.trim()) return;
    toast.success(`Message sent to ${messageStudent}`);
    setMessageStudent(null);
    setMessage("");
  };

  return <div className="space-y-6 pb-10"><div><p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-blue-600"><GraduationCap className="size-4" /> Faculty workspace</p><h1 className="text-2xl font-bold tracking-tight text-slate-950 md:text-3xl">Teaching overview</h1><p className="mt-2 text-sm text-slate-500">Keep your classes moving forward with a focused view of progress and action items.</p></div><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard label="Active classes" value="04" detail="142 students total" icon={BookOpen} /><StatCard label="Students tracked" value="142" detail="96% active this week" icon={UsersRound} tone="violet" /><StatCard label="Pending grading" value="28" detail="-12 from last week" icon={ClipboardCheck} tone="amber" /><StatCard label="Avg. attendance" value="91.8%" detail="Above department avg." icon={UserCheck} tone="emerald" /></div><div className="grid gap-6 xl:grid-cols-[0.82fr_1.18fr]"><section className={cardClass}><SectionTitle title="Quick grading queue" caption="The submissions that need your attention." action="Open gradebook" onAction={() => setPanel("gradebook")} /><div className="mt-5 space-y-3">{gradingItems.map((item, index) => <div key={item} className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3"><div className="flex size-9 items-center justify-center rounded-lg bg-white text-xs font-bold text-slate-500 shadow-sm">{index + 1}</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-slate-800">{item}</p><p className="mt-1 text-xs text-slate-500">{index === 0 ? "12 submissions" : `${8 + index * 4} submissions`} · due today</p>{graded[item] && <p className="mt-1 text-xs font-bold text-emerald-600">Latest grade: {graded[item]}</p>}</div><button type="button" onClick={() => setReviewing(item)} className="rounded-lg bg-blue-50 px-2.5 py-2 text-xs font-bold text-blue-600 hover:bg-blue-100">Review</button></div>)}</div></section><section className={cardClass}><SectionTitle title="Subject progress" caption="Curriculum progress across your active classes." action="View analytics" onAction={() => setPanel("analytics")} /><div className="mt-6 space-y-5">{subjects.map((subject) => <div key={subject.name}><div className="mb-2 flex items-center justify-between text-xs"><span className="font-semibold text-slate-700">{subject.name}</span><span className="font-bold text-slate-900">{subject.progress}%</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${subject.color}`} style={{ width: `${subject.progress}%` }} /></div></div>)}</div></section></div><section className={cardClass}><SectionTitle title="Student attendance manager" caption="Review attendance risk before it impacts performance." action="Export attendance" onAction={exportAttendance} /><div className="mt-5 overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm"><thead><tr className="border-b border-slate-100 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400"><th className="pb-3">Student</th><th className="pb-3">Class</th><th className="pb-3">Attendance</th><th className="pb-3">Status</th><th className="pb-3">Action</th></tr></thead><tbody>{attendanceStudents.map((student) => <tr key={student.name} className="border-b border-slate-50 last:border-0"><td className="py-4 font-semibold text-slate-800">{student.name}</td><td className="py-4 text-slate-500">{student.className}</td><td className="py-4 font-bold text-slate-700">{student.attendance}</td><td className="py-4"><span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${student.status === "On track" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{student.status}</span></td><td className="py-4"><button type="button" onClick={() => openMessage(student.name)} className="text-xs font-bold text-blue-600 hover:text-blue-700">Message</button></td></tr>)}</tbody></table></div></section>{reviewing && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-labelledby="grading-title"><div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-600">Quick grading queue</p><h2 id="grading-title" className="mt-2 text-xl font-bold text-slate-900">Grade {reviewing}</h2><p className="mt-1 text-sm text-slate-500">Choose the grade to save for this submission batch.</p></div><button type="button" aria-label="Close grading dialog" onClick={() => setReviewing(null)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X className="size-4" /></button></div><div className="mt-6 grid grid-cols-2 gap-3">{["A", "B", "C", "Needs revision"].map((grade) => <button type="button" key={grade} onClick={() => saveGrade(grade)} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50">{grade}</button>)}</div></div></div>}{panel && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-labelledby="teacher-panel-title"><div className="max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-600">Teacher workspace</p><h2 id="teacher-panel-title" className="mt-2 text-xl font-bold text-slate-900">{panel === "gradebook" ? "Gradebook" : "Subject analytics"}</h2><p className="mt-1 text-sm text-slate-500">{panel === "gradebook" ? "Review every active submission and its saved grade." : "Compare progress across your current subjects."}</p></div><button type="button" aria-label="Close teacher view" onClick={() => setPanel(null)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X className="size-4" /></button></div>{panel === "gradebook" ? <div className="mt-6 overflow-x-auto"><table className="w-full min-w-[560px] text-left text-sm"><thead><tr className="border-b border-slate-100 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400"><th className="pb-3">Assignment</th><th className="pb-3">Submissions</th><th className="pb-3">Status</th><th className="pb-3">Action</th></tr></thead><tbody>{gradingItems.map((item, index) => <tr key={item} className="border-b border-slate-50"><td className="py-4 font-semibold text-slate-800">{item}</td><td className="py-4 text-slate-500">{index === 0 ? 12 : 8 + index * 4}</td><td className="py-4 text-xs font-bold text-slate-600">{graded[item] ?? "Pending"}</td><td className="py-4"><button type="button" onClick={() => { setPanel(null); setReviewing(item); }} className="text-xs font-bold text-blue-600">Review</button></td></tr>)}</tbody></table></div> : <div className="mt-6 grid gap-4 sm:grid-cols-2">{subjects.map((subject) => <div key={subject.name} className="rounded-xl border border-slate-200 p-4"><div className="flex items-center justify-between"><p className="text-sm font-bold text-slate-800">{subject.name}</p><span className="text-sm font-bold text-blue-600">{subject.progress}%</span></div><div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${subject.color}`} style={{ width: `${subject.progress}%` }} /></div><p className="mt-3 text-xs leading-5 text-slate-500">{subject.progress >= 75 ? "Cohort is progressing well." : "Consider an additional support session."}</p></div>)}</div>}</div></div>}{messageStudent && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-labelledby="message-dialog-title"><form onSubmit={sendMessage} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-600">Student communication</p><h2 id="message-dialog-title" className="mt-2 text-xl font-bold text-slate-900">Message {messageStudent}</h2><p className="mt-1 text-sm text-slate-500">Send a quick check-in to this student.</p></div><button type="button" aria-label="Close message dialog" onClick={() => setMessageStudent(null)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X className="size-4" /></button></div><label className="mt-6 block"><span className="mb-2 block text-xs font-bold text-slate-600">Message</span><textarea aria-label={`Message for ${messageStudent}`} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Write your message..." rows={5} className="w-full resize-none rounded-xl border border-slate-200 px-3.5 py-3 text-sm text-slate-800 outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-50" /></label><div className="mt-5 flex justify-end gap-3"><Button type="button" variant="outline" onClick={() => setMessageStudent(null)} className="h-10 rounded-xl border-slate-200 px-4 font-bold text-slate-600">Cancel</Button><Button type="submit" disabled={!message.trim()} className="h-10 rounded-xl bg-blue-500 px-4 font-bold text-white hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-50">Send Message</Button></div></form></div>}</div>;
}
