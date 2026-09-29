"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useSupabaseQuery } from "@/hooks/use-supabase-query";
import { getStoredSession, hasSupabaseConfig, supabaseRequest } from "@/lib/supabase";
import { BriefcaseBusiness, CalendarDays, CheckCircle2, Clock3, FilePlus2, Send, X } from "lucide-react";

type ApplicationStatus = "Under Review" | "Interview Scheduled" | "Shortlisted" | "Rejected";
export type ApplicationRecord = { id: string; company_name: string; position_title: string; status: ApplicationStatus; submitted_at: string; application_type: string | null };

type ApplicationDraft = { companyName: string; positionTitle: string; applicationType: string; submittedAt: string };

const fallbackApplications: ApplicationRecord[] = [
  { id: "vertex-labs", company_name: "Vertex Labs", position_title: "Software Engineer Intern", status: "Under Review", submitted_at: "2025-04-08", application_type: "Internship" },
  { id: "northstar-ai", company_name: "Northstar AI", position_title: "Machine Learning Associate", status: "Interview Scheduled", submitted_at: "2025-04-02", application_type: "Job" },
  { id: "kite-financial", company_name: "Kite Financial", position_title: "Data Analyst", status: "Shortlisted", submitted_at: "2025-03-28", application_type: "Placement" },
  { id: "orbit-systems", company_name: "Orbit Systems", position_title: "Frontend Developer", status: "Rejected", submitted_at: "2025-03-16", application_type: "Job" },
];

const statusStyles: Record<ApplicationStatus, string> = {
  "Under Review": "bg-blue-50 text-blue-700",
  "Interview Scheduled": "bg-violet-50 text-violet-700",
  Shortlisted: "bg-emerald-50 text-emerald-700",
  Rejected: "bg-red-50 text-red-700",
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(new Date(`${value}T00:00:00Z`));
}

export function ApplicationsView() {
  const session = getStoredSession();
  const profileId = session?.user.id;
  const storageKey = profileId ? `intellilearn-applications-${profileId}` : "intellilearn-applications-demo";
  const [showForm, setShowForm] = useState(false);
  const [draft, setDraft] = useState<ApplicationDraft>({ companyName: "", positionTitle: "", applicationType: "Job", submittedAt: new Date().toISOString().slice(0, 10) });
  const [localApplications, setLocalApplications] = useState<ApplicationRecord[]>(() => {
    if (typeof window === "undefined") return fallbackApplications;
    try { return JSON.parse(window.localStorage.getItem(storageKey) ?? "null") ?? fallbackApplications; } catch { return fallbackApplications; }
  });
  const applicationsPath = profileId ? `applications?student_id=eq.${encodeURIComponent(profileId)}&select=*&order=submitted_at.desc` : "";
  const applicationsQuery = useSupabaseQuery<ApplicationRecord[]>(applicationsPath, localApplications, { enabled: Boolean(profileId), intervalMs: 12000 });
  const applications = profileId && applicationsQuery.data.length ? applicationsQuery.data : localApplications;
  const counts = useMemo(() => ({ active: applications.filter((application) => application.status !== "Rejected").length, interviews: applications.filter((application) => application.status === "Interview Scheduled").length, shortlisted: applications.filter((application) => application.status === "Shortlisted").length }), [applications]);

  const updateDraft = (field: keyof ApplicationDraft, value: string) => setDraft((current) => ({ ...current, [field]: value }));
  const submitApplication = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft.companyName.trim() || !draft.positionTitle.trim() || !draft.submittedAt) {
      toast.error("Add a company, position, and submission date before applying.");
      return;
    }
    const application: ApplicationRecord = { id: crypto.randomUUID(), company_name: draft.companyName.trim(), position_title: draft.positionTitle.trim(), status: "Under Review", submitted_at: draft.submittedAt, application_type: draft.applicationType };
    if (hasSupabaseConfig && profileId) {
      try {
        const created = await supabaseRequest<ApplicationRecord[]>("applications", { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify({ student_id: profileId, company_name: application.company_name, position_title: application.position_title, application_type: application.application_type, status: application.status, submitted_at: application.submitted_at }) });
        setLocalApplications((current) => [...(created.length ? created : [application]), ...current]);
      } catch {
        setLocalApplications((current) => [application, ...current]);
        toast.error("The application was saved locally because Supabase could not be reached.");
      }
    } else {
      setLocalApplications((current) => [application, ...current]);
    }
    const nextApplications = [application, ...localApplications];
    window.localStorage.setItem(storageKey, JSON.stringify(nextApplications));
    setDraft({ companyName: "", positionTitle: "", applicationType: "Job", submittedAt: new Date().toISOString().slice(0, 10) });
    setShowForm(false);
    toast.success("Application submitted");
    await applicationsQuery.refresh();
  };

  return <div className="space-y-6 pb-12"><div className="flex flex-col justify-between gap-4 md:flex-row md:items-end"><div><p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-blue-600"><BriefcaseBusiness className="size-4" /> Career applications</p><h1 className="text-2xl font-bold tracking-tight text-slate-950 md:text-3xl">Applications</h1><p className="mt-2 text-sm text-slate-500">Keep every opportunity in view and know what action comes next.</p></div><Button onClick={() => setShowForm((current) => !current)} className="h-10 rounded-xl bg-blue-500 px-4 font-bold text-white hover:bg-blue-600"><FilePlus2 className="size-4" /> {showForm ? "Close form" : "Submit application"}</Button></div><div className="grid gap-4 sm:grid-cols-3"><div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm"><p className="text-xs font-bold uppercase tracking-wide text-slate-400">Active applications</p><p className="mt-3 text-3xl font-bold text-slate-950">{counts.active}</p><p className="mt-1 text-xs font-medium text-blue-600">Currently being considered</p></div><div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm"><p className="text-xs font-bold uppercase tracking-wide text-slate-400">Interviews</p><p className="mt-3 text-3xl font-bold text-slate-950">{counts.interviews}</p><p className="mt-1 text-xs font-medium text-violet-600">Scheduled conversations</p></div><div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm"><p className="text-xs font-bold uppercase tracking-wide text-slate-400">Shortlisted</p><p className="mt-3 text-3xl font-bold text-slate-950">{counts.shortlisted}</p><p className="mt-1 text-xs font-medium text-emerald-600">Ready for the next step</p></div></div>{showForm && <form onSubmit={submitApplication} className="rounded-2xl border border-blue-100 bg-blue-50/60 p-5 shadow-sm md:p-6"><div className="flex items-start justify-between gap-4"><div><h2 className="text-base font-bold text-slate-900">Add an application</h2><p className="mt-1 text-sm text-slate-500">Record a job, internship, or placement submission.</p></div><button type="button" aria-label="Close application form" onClick={() => setShowForm(false)} className="rounded-lg p-2 text-slate-400 hover:bg-white"><X className="size-4" /></button></div><div className="mt-5 grid gap-4 md:grid-cols-2"><label className="block"><span className="mb-2 block text-xs font-bold text-slate-600">Company name</span><input aria-label="Company name" value={draft.companyName} onChange={(event) => updateDraft("companyName", event.target.value)} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-50" /></label><label className="block"><span className="mb-2 block text-xs font-bold text-slate-600">Position title</span><input aria-label="Position title" value={draft.positionTitle} onChange={(event) => updateDraft("positionTitle", event.target.value)} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-50" /></label><label className="block"><span className="mb-2 block text-xs font-bold text-slate-600">Application type</span><select aria-label="Application type" value={draft.applicationType} onChange={(event) => updateDraft("applicationType", event.target.value)} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-50"><option>Job</option><option>Internship</option><option>Placement</option></select></label><label className="block"><span className="mb-2 block text-xs font-bold text-slate-600">Submission date</span><input aria-label="Submission date" type="date" value={draft.submittedAt} onChange={(event) => updateDraft("submittedAt", event.target.value)} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-50" /></label></div><Button type="submit" className="mt-5 h-10 rounded-xl bg-blue-500 px-4 font-bold text-white hover:bg-blue-600"><Send className="size-4" /> Apply now</Button></form>}<section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm md:p-6"><div className="flex items-center justify-between gap-3"><div><h2 className="text-base font-bold text-slate-900">Your application tracker</h2><p className="mt-1 text-sm text-slate-500">Live status for every opportunity you have submitted.</p></div><Clock3 className="size-5 text-slate-300" /></div><div className="mt-5 space-y-3">{applications.map((application) => <article key={application.id} className="flex flex-col gap-4 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 md:flex-row md:items-center"><div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white text-blue-600 shadow-sm"><BriefcaseBusiness className="size-5" /></div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="font-bold text-slate-900">{application.company_name}</h3><span className="text-xs text-slate-400">{application.application_type ?? "Application"}</span></div><p className="mt-1 text-sm font-semibold text-slate-600">{application.position_title}</p><p className="mt-2 flex items-center gap-1.5 text-xs text-slate-400"><CalendarDays className="size-3.5" /> Submitted {formatDate(application.submitted_at)}</p></div><div className="flex items-center gap-3 md:flex-col md:items-end"><span className={`rounded-full px-3 py-1.5 text-[11px] font-bold ${statusStyles[application.status]}`}>{application.status}</span>{application.status === "Shortlisted" && <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-600"><CheckCircle2 className="size-3.5" /> Next step ready</span>}</div></article>)}{applications.length === 0 && <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">No applications yet. Submit your first one above.</div>}</div></section></div>;
}
