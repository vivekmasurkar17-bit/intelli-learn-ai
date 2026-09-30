"use client";

import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { BarChart3, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/current-user";
import { createNotification } from "@/lib/notifications";
import { getStoredSession, hasSupabaseConfig, supabaseRequest } from "@/lib/supabase";
import { saveMaterial, type MentorshipMaterial } from "@/lib/mentorship-store";

const cardClass = "rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/30 md:p-6";
type Filter = "All Students" | "Needs Focus (<50%)" | "Average (50-75%)" | "Top Scorers (>75%)";
type Row = { id: string; name: string; email: string; subject: string; mark: number };
const allRows: Row[] = [
  { id: "aarav-dsa", name: "Aarav Sharma", email: "aarav@university.edu · Roll 24CS001", subject: "Data Structures", mark: 46 },
  { id: "ishita-ml", name: "Ishita Rao", email: "ishita@university.edu · Roll 24CS014", subject: "Machine Learning", mark: 84 },
  { id: "rohan-db", name: "Rohan Verma", email: "rohan@university.edu · Roll 24CS022", subject: "Database Systems", mark: 58 },
  { id: "kabir-web", name: "Kabir Nair", email: "kabir@university.edu · Roll 24CS031", subject: "Web Technology", mark: 76 },
  { id: "meera-db", name: "Meera Joshi", email: "meera@university.edu · Roll 24CS009", subject: "Database Systems", mark: 42 },
  { id: "rhea-dsa", name: "Rhea Kapoor", email: "rhea@university.edu · Roll 24CS041", subject: "Data Structures", mark: 68 },
];

function getAssignedSubjects() {
  const user = getCurrentUser();
  const metadata = (getStoredSession()?.user.user_metadata ?? {}) as { subjectsTaught?: string; subjects_taught?: string; subjects?: string | string[] };
  const storedProfile = typeof window !== "undefined" ? window.localStorage.getItem("intellilearn-profile") : null;
  let profileSubjects = "";
  if (storedProfile) {
    try { profileSubjects = String((JSON.parse(storedProfile) as { subjectsTaught?: string }).subjectsTaught ?? ""); } catch { profileSubjects = ""; }
  }
  const currentUserSubjects = user ? (user as { subjectsTaught?: string }).subjectsTaught : undefined;
  const raw = profileSubjects || metadata.subjectsTaught || metadata.subjects_taught || (Array.isArray(metadata.subjects) ? metadata.subjects.join(",") : metadata.subjects) || currentUserSubjects;
  if (raw) return raw.split(",").map((subject) => subject.trim()).filter(Boolean);
  if (user?.name === "Dr. Meera Iyer") return ["Data Structures", "Machine Learning"];
  return [];
}

export function TeacherPerformanceHub() {
  const [assignedSubjects, setAssignedSubjects] = useState<string[]>([]);
  const [activeSubject, setActiveSubject] = useState("");
  const [filter, setFilter] = useState<Filter>("All Students");
  useEffect(() => {
    const subjects = getAssignedSubjects();
    setAssignedSubjects(subjects);
    setActiveSubject(subjects[0] ?? "");
  }, []);
  const [selected, setSelected] = useState<string[]>([]);
  const [modalStudents, setModalStudents] = useState<Row[] | null>(null);
  const [materialType, setMaterialType] = useState<MentorshipMaterial["type"]>("Note");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [resource, setResource] = useState("");
  const rows = allRows.filter((row) => row.subject === activeSubject);
  const visibleRows = rows.filter((row) => filter === "All Students" || (filter === "Needs Focus (<50%)" && row.mark < 50) || (filter === "Average (50-75%)" && row.mark >= 50 && row.mark <= 75) || (filter === "Top Scorers (>75%)" && row.mark > 75));
  const belowAverageIds = rows.filter((row) => row.mark < 75).map((row) => row.id);
  const openModal = (students: Row[]) => { setModalStudents(students); setTitle(""); setDescription(""); setResource(""); };
  const toggleAll = () => setSelected(visibleRows.every((row) => selected.includes(row.id)) ? [] : visibleRows.map((row) => row.id));
  const sendBatchMaterial = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!modalStudents?.length || !title.trim() || !resource.trim()) return;
    const targets = modalStudents.filter((row) => row.subject === activeSubject);
    const teacher = getCurrentUser();
    const teacherName = teacher?.name || "Teacher";
    const materialTitle = `${title.trim()}${description.trim() ? ` — ${description.trim()}` : ""}`;
    targets.forEach((row) => saveMaterial({ id: `batch-${Date.now()}-${row.id}`, student: row.name, subject: row.subject, title: materialTitle, type: materialType, url: resource.trim(), sender: teacherName, createdAt: "Just now" }));
    if (hasSupabaseConfig) {
      await Promise.all(targets.map(async (row) => {
        await supabaseRequest("targeted_materials", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ student_id: row.id, teacher_id: teacher?.id ?? null, teacher_name: teacherName, subject: activeSubject, title: title.trim(), description: description.trim(), material_type: materialType === "Note" ? "Note PDF" : materialType === "Video" ? "Video URL" : "Practice Link", resource_url: resource.trim() }) }).catch(() => undefined);
        await createNotification({ userId: row.id, title: "New Study Material Shared", message: `${teacherName} shared '${title.trim()}' for ${activeSubject}`, actionUrl: "/student#overview" }).catch(() => undefined);
      }));
    }
    toast.success(`Material sent to ${targets.length} student${targets.length === 1 ? "" : "s"} in ${activeSubject}`);
    setModalStudents(null); setSelected([]);
  };
  const status = (mark: number) => mark < 50 ? "Needs Focus" : mark <= 75 ? "Average" : "Above Average";
  const barTone = (mark: number) => mark < 50 ? "bg-rose-500" : mark <= 75 ? "bg-amber-400" : "bg-emerald-500";
  const cards = [["Total Students", rows.length.toString(), "bg-blue-50 text-blue-600"], ["Class Average Marks", `${rows.length ? Math.round(rows.reduce((sum, row) => sum + row.mark, 0) / rows.length) : 0}%`, "bg-violet-50 text-violet-600"], ["Average Scorers (50%-75%)", `${rows.filter((row) => row.mark >= 50 && row.mark <= 75).length}`, "bg-amber-50 text-amber-600"], ["Needs Focus / At-Risk (<50%)", `${rows.filter((row) => row.mark < 50).length}`, "bg-rose-50 text-rose-600"]];
  return <div className="space-y-6 pb-24"><div><p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-blue-600"><BarChart3 className="size-4" /> Faculty analytics</p><h1 className="text-2xl font-bold tracking-tight text-slate-950 md:text-3xl">Student Analytics & Batch Mentorship</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Scan performance, prioritize support, and share targeted resources with one or many learners at once.</p></div><div className="flex flex-col justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 p-4 sm:flex-row sm:items-center"><div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-blue-600">Subject access boundary</p><p className="mt-1 text-lg font-bold text-slate-950">Subject Workspace: {activeSubject || "No subject assigned"}</p><p className="mt-1 text-xs text-slate-600">Only students, marks, and analytics from your assigned subject are shown.</p></div>{assignedSubjects.length > 1 && <label className="flex items-center gap-2 rounded-xl border border-blue-200 bg-white px-3 py-2"><span className="text-xs font-bold text-slate-500">Switch subject</span><select aria-label="Switch assigned subject" value={activeSubject} onChange={(event) => { setActiveSubject(event.target.value); setSelected([]); }} className="max-w-[190px] bg-transparent text-sm font-bold text-slate-800 outline-none">{assignedSubjects.map((subject) => <option key={subject}>{subject}</option>)}</select></label>}</div><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map(([label, value, color]) => <div key={label} className={cardClass}><span className={`flex size-10 items-center justify-center rounded-xl ${color}`}><BarChart3 className="size-5" /></span><p className="mt-5 text-2xl font-bold text-slate-950">{value}</p><p className="mt-1 text-sm font-semibold text-slate-600">{label}</p></div>)}</div><section className={cardClass}><div className="flex flex-col gap-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-base font-bold text-slate-900">{activeSubject || "Subject"} student analysis</h2><p className="mt-1 text-sm text-slate-500">This table is restricted to students enrolled in your active subject workspace.</p></div><button type="button" onClick={() => setSelected(belowAverageIds)} disabled={!rows.length} className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100 disabled:opacity-50">Select All Below Average</button></div><div className="flex flex-wrap gap-2">{(["All Students", "Needs Focus (<50%)", "Average (50-75%)", "Top Scorers (>75%)"] as Filter[]).map((item) => <button type="button" key={item} onClick={() => setFilter(item)} className={`rounded-xl px-3.5 py-2 text-xs font-bold ${filter === item ? "bg-slate-950 text-white" : "border border-slate-200 bg-white text-slate-500 hover:bg-slate-50"}`}>{item}</button>)}</div></div><div className="mt-5 overflow-x-auto"><table className="w-full min-w-[980px] text-left text-sm"><thead><tr className="border-b border-slate-100 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400"><th className="w-12 pb-3"><input aria-label="Select all visible students" type="checkbox" checked={visibleRows.length > 0 && visibleRows.every((row) => selected.includes(row.id))} onChange={toggleAll} className="size-4 accent-blue-600" /></th><th className="pb-3">Student profile</th><th className="pb-3">Subject & marks</th><th className="pb-3">Performance</th><th className="pb-3">Status</th><th className="pb-3">Action</th></tr></thead><tbody>{visibleRows.map((row) => <tr key={row.id} className="border-b border-slate-50 last:border-0"><td className="py-4"><input aria-label={`Select ${row.name}`} type="checkbox" checked={selected.includes(row.id)} onChange={() => setSelected((current) => current.includes(row.id) ? current.filter((id) => id !== row.id) : [...current, row.id])} className="size-4 accent-blue-600" /></td><td className="py-4"><div className="flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">{row.name.split(" ").map((part) => part[0]).join("")}</span><div><p className="font-bold text-slate-800">{row.name}</p><p className="mt-1 text-xs text-slate-500">{row.email}</p></div></div></td><td className="py-4"><p className="font-semibold text-slate-800">{row.subject}</p><p className="mt-1 text-xs font-bold text-slate-500">{row.mark}/100</p></td><td className="py-4"><div className="flex items-center gap-3"><div className="h-2.5 w-32 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${barTone(row.mark)}`} style={{ width: `${row.mark}%` }} /></div><span className="w-10 font-bold text-slate-700">{row.mark}%</span></div></td><td className="py-4"><span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${row.mark < 50 ? "bg-rose-50 text-rose-700" : row.mark <= 75 ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700"}`}>{status(row.mark)}</span></td><td className="py-4"><div className="flex flex-wrap gap-2"><button type="button" onClick={() => openModal([row])} className="rounded-lg bg-blue-50 px-2.5 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100">Send Notes</button><button type="button" onClick={() => toast.success(`1-on-1 focus plan opened for ${row.name}`)} className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">1-on-1 Focus</button></div></td></tr>)}</tbody></table>{!rows.length ? <p className="p-8 text-center text-sm text-slate-500">No performance records are available for this assigned subject.</p> : visibleRows.length === 0 && <p className="p-8 text-center text-sm text-slate-500">No students match this filter.</p>}</div></section>{selected.length > 0 && <div className="fixed inset-x-4 bottom-5 z-40 mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-950 px-4 py-3 text-white shadow-2xl"><p className="text-sm font-bold">{selected.length} student{selected.length === 1 ? "" : "s"} selected</p><Button type="button" onClick={() => openModal(rows.filter((row) => selected.includes(row.id)))} className="h-10 rounded-xl bg-blue-500 px-4 text-xs font-bold text-white hover:bg-blue-400"><Send className="size-4" /> Send Material to {selected.length} Selected Student{selected.length === 1 ? "" : "s"}</Button></div>}{modalStudents && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true"><form onSubmit={sendBatchMaterial} className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl"><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-600">Batch mentorship · {activeSubject}</p><h2 className="mt-2 text-xl font-bold text-slate-900">Send material to {modalStudents.length} student{modalStudents.length === 1 ? "" : "s"}</h2><p className="mt-1 text-sm text-slate-500">This resource will be shared directly with each selected learner in {activeSubject}.</p></div><button type="button" aria-label="Close batch material dialog" onClick={() => setModalStudents(null)} className="rounded-xl p-2 text-slate-400 hover:bg-slate-100"><X className="size-5" /></button></div><div className="mt-6 grid gap-4"><label><span className="mb-2 block text-xs font-bold text-slate-600">Material type</span><select value={materialType} onChange={(event) => setMaterialType(event.target.value as MentorshipMaterial["type"])} className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm"><option value="Note">Note PDF</option><option value="Video">Video URL</option><option value="Link">Practice Link</option></select></label><label><span className="mb-2 block text-xs font-bold text-slate-600">Title</span><input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Database normalization practice" className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-50" /></label><label><span className="mb-2 block text-xs font-bold text-slate-600">Description</span><textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={3} placeholder="Add context for why this material matters." className="w-full resize-none rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-50" /></label><label><span className="mb-2 block text-xs font-bold text-slate-600">Resource URL</span><input value={resource} onChange={(event) => setResource(event.target.value)} placeholder="https://..." className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-50" /></label></div><div className="mt-6 flex justify-end gap-3"><Button type="button" variant="outline" onClick={() => setModalStudents(null)} className="rounded-xl font-bold">Cancel</Button><Button type="submit" disabled={!title.trim() || !resource.trim()} className="rounded-xl bg-blue-500 font-bold text-white hover:bg-blue-600">Send to selected students</Button></div></form></div>}</div>;
}
