"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ArrowUpRight, BriefcaseBusiness, CalendarDays, CheckCircle2, Download, Search, Target, UsersRound, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

export type RecruiterView = "recruiter-overview" | "recruiter-search" | "recruiter-open-roles" | "recruiter-shortlisted" | "recruiter-campus-visits";

type Candidate = {
  name: string;
  role: string;
  skills: string;
  match: number;
  cgpa: number;
  readiness: number;
  experience: string;
  availability: string;
  initials: string;
  color: string;
};

type OpenRole = {
  id: number;
  title: string;
  department: string;
  skills: string;
  packageCtc: string;
  description: string;
  applicants: number;
  status: "Open" | "Draft";
};

const cardClass = "rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/30 md:p-6";

const candidates: Candidate[] = [
  { name: "Ananya Mehta", role: "Full-stack engineer", skills: "React · Node.js · PostgreSQL", match: 94, cgpa: 9.1, readiness: 92, experience: "2 internships", availability: "Available in 30 days", initials: "AM", color: "bg-blue-500" },
  { name: "Kabir Nair", role: "Data scientist", skills: "Python · ML · TensorFlow", match: 88, cgpa: 8.8, readiness: 86, experience: "1 internship · 3 projects", availability: "Available immediately", initials: "KN", color: "bg-violet-500" },
  { name: "Rhea Kapoor", role: "Product engineer", skills: "TypeScript · Next.js · UX", match: 76, cgpa: 8.5, readiness: 79, experience: "2 projects · Open source", availability: "Available in 60 days", initials: "RK", color: "bg-amber-500" },
];

const initialRoles: OpenRole[] = [
  { id: 1, title: "Software Engineer", department: "Engineering", skills: "React · Node.js · PostgreSQL", packageCtc: "₹18–24 LPA", description: "Build reliable product experiences with a collaborative engineering team.", applicants: 128, status: "Open" },
  { id: 2, title: "ML Associate", department: "Data & AI", skills: "Python · TensorFlow · SQL", packageCtc: "₹16–22 LPA", description: "Help ship applied machine learning systems for customer-facing products.", applicants: 64, status: "Open" },
  { id: 3, title: "Product Analyst", department: "Product", skills: "SQL · Analytics · Communication", packageCtc: "₹12–16 LPA", description: "Turn product data into decisions that improve the learner experience.", applicants: 41, status: "Draft" },
];

const campusVisits = [
  { company: "Vertex Labs", focus: "Software Engineering", date: "18 Apr 2025", time: "10:00 AM – 4:00 PM", location: "Main campus · Innovation Hall", status: "Confirmed" },
  { company: "Northstar AI", focus: "ML & Data Science", date: "24 Apr 2025", time: "9:30 AM – 2:00 PM", location: "Virtual + Main campus", status: "Confirmed" },
  { company: "Kite Financial", focus: "Product Analytics", date: "02 May 2025", time: "11:00 AM – 3:00 PM", location: "Main campus · Hall B", status: "Planning" },
];

function Header({ eyebrow, title, caption, icon: Icon }: { eyebrow: string; title: string; caption: string; icon: LucideIcon }) {
  return <div><p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-blue-600"><Icon className="size-4" /> {eyebrow}</p><h1 className="text-2xl font-bold tracking-tight text-slate-950 md:text-3xl">{title}</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">{caption}</p></div>;
}

function StatCard({ label, value, detail, icon: Icon, tone }: { label: string; value: string; detail: string; icon: LucideIcon; tone: string }) {
  return <div className={cardClass}><span className={`flex size-10 items-center justify-center rounded-xl ${tone}`}><Icon className="size-5" /></span><p className="mt-5 text-2xl font-bold tracking-tight text-slate-950">{value}</p><p className="mt-1 text-sm font-semibold text-slate-600">{label}</p><p className="mt-2 text-xs font-medium text-emerald-600">{detail}</p></div>;
}

function CandidateCard({ candidate, shortlisted, requested, onResume, onShortlist, onInterview }: { candidate: Candidate; shortlisted: boolean; requested: boolean; onResume: () => void; onShortlist: () => void; onInterview: () => void }) {
  return <article className="rounded-2xl border border-slate-200 p-4 transition hover:border-blue-200 hover:shadow-sm"><div className="flex items-start justify-between gap-3"><div className={`flex size-11 items-center justify-center rounded-full text-sm font-bold text-white ${candidate.color}`}>{candidate.initials}</div><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">{candidate.match}% match</span></div><h3 className="mt-4 text-sm font-bold text-slate-900">{candidate.name}</h3><p className="mt-1 text-xs text-slate-500">{candidate.role}</p><p className="mt-3 text-xs leading-5 text-slate-600">{candidate.skills}</p><div className="mt-4 grid grid-cols-2 gap-2 text-[11px]"><span className="rounded-lg bg-slate-50 px-2.5 py-2 font-semibold text-slate-600">CGPA <b className="text-slate-900">{candidate.cgpa}</b></span><span className="rounded-lg bg-slate-50 px-2.5 py-2 font-semibold text-slate-600">Readiness <b className="text-slate-900">{candidate.readiness}</b></span></div><div className="mt-4 flex flex-wrap gap-2"><button type="button" onClick={onResume} className="flex-1 rounded-lg border border-slate-200 px-2 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">View resume</button><button type="button" onClick={onShortlist} className={`rounded-lg px-2 py-2 text-xs font-bold ${shortlisted ? "bg-emerald-50 text-emerald-700" : "bg-violet-50 text-violet-600 hover:bg-violet-100"}`}>{shortlisted ? "Shortlisted" : "Shortlist"}</button><button type="button" onClick={onInterview} disabled={requested} className="rounded-lg bg-blue-50 px-2 py-2 text-xs font-bold text-blue-600 hover:bg-blue-100 disabled:bg-slate-100 disabled:text-slate-500">{requested ? "Requested" : "Interview"}</button></div></article>;
}

export function RecruiterDashboard({ view = "recruiter-overview" }: { view?: RecruiterView }) {
  const [query, setQuery] = useState("");
  const [skillFilter, setSkillFilter] = useState("");
  const [minimumCgpa, setMinimumCgpa] = useState("0");
  const [minimumReadiness, setMinimumReadiness] = useState("0");
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [shortlisted, setShortlisted] = useState<string[]>([]);
  const [requested, setRequested] = useState<string[]>([]);
  const [roles, setRoles] = useState(initialRoles);
  const [createRoleOpen, setCreateRoleOpen] = useState(false);
  const [roleForm, setRoleForm] = useState({ title: "", department: "Engineering", skills: "", packageCtc: "", description: "" });

  const filteredCandidates = useMemo(() => candidates.filter((candidate) => {
    const haystack = `${candidate.name} ${candidate.role} ${candidate.skills}`.toLowerCase();
    return haystack.includes(query.toLowerCase()) && haystack.includes(skillFilter.toLowerCase()) && candidate.cgpa >= Number(minimumCgpa) && candidate.readiness >= Number(minimumReadiness);
  }), [minimumCgpa, minimumReadiness, query, skillFilter]);

  const toggleShortlist = (name: string) => {
    setShortlisted((current) => current.includes(name) ? current.filter((candidate) => candidate !== name) : [...current, name]);
  };

  const requestInterview = (name: string) => {
    setRequested((current) => current.includes(name) ? current : [...current, name]);
    toast.success(`Interview request sent for ${name}`);
  };

  const createRole = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!roleForm.title.trim() || !roleForm.skills.trim() || !roleForm.packageCtc.trim() || !roleForm.description.trim()) return;
    setRoles((current) => [{ id: Date.now(), title: roleForm.title.trim(), department: roleForm.department, skills: roleForm.skills.trim(), packageCtc: roleForm.packageCtc.trim(), description: roleForm.description.trim(), applicants: 0, status: "Open" }, ...current]);
    setRoleForm({ title: "", department: "Engineering", skills: "", packageCtc: "", description: "" });
    setCreateRoleOpen(false);
    toast.success("Open role created");
  };

  const displayCandidates = view === "recruiter-shortlisted" ? candidates.filter((candidate) => shortlisted.includes(candidate.name)) : filteredCandidates;

  return <div className="space-y-6 pb-10">{view === "recruiter-search" && <><Header eyebrow="Talent intelligence" title="Talent search" caption="Search student profiles by skills, CGPA, and readiness score." icon={Search} /><TalentSearchControls query={query} skillFilter={skillFilter} minimumCgpa={minimumCgpa} minimumReadiness={minimumReadiness} setQuery={setQuery} setSkillFilter={setSkillFilter} setMinimumCgpa={setMinimumCgpa} setMinimumReadiness={setMinimumReadiness} /><section className={cardClass}><div className="flex items-center justify-between gap-3"><div><h2 className="text-base font-bold text-slate-900">Matching student profiles</h2><p className="mt-1 text-sm text-slate-500">{displayCandidates.length} candidates match your current filters.</p></div></div><div className="mt-6 grid gap-4 lg:grid-cols-3">{displayCandidates.map((candidate) => <CandidateCard key={candidate.name} candidate={candidate} shortlisted={shortlisted.includes(candidate.name)} requested={requested.includes(candidate.name)} onResume={() => setSelectedCandidate(candidate)} onShortlist={() => toggleShortlist(candidate.name)} onInterview={() => requestInterview(candidate.name)} />)}{displayCandidates.length === 0 && <div className="col-span-full rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">No candidates match those filters.</div>}</div></section></>}{view === "recruiter-open-roles" && <OpenRolesView roles={roles} onCreate={() => setCreateRoleOpen(true)} />}{view === "recruiter-shortlisted" && <><Header eyebrow="Talent pipeline" title="Shortlisted candidates" caption="Candidates marked for upcoming interview rounds." icon={CheckCircle2} /><section className={cardClass}><div className="grid gap-4 lg:grid-cols-3">{displayCandidates.map((candidate) => <CandidateCard key={candidate.name} candidate={candidate} shortlisted requested={requested.includes(candidate.name)} onResume={() => setSelectedCandidate(candidate)} onShortlist={() => toggleShortlist(candidate.name)} onInterview={() => requestInterview(candidate.name)} />)}{displayCandidates.length === 0 && <div className="col-span-full rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">Shortlist candidates from Talent search to see them here.</div>}</div></section></>}{view === "recruiter-campus-visits" && <CampusVisitsView />}{view === "recruiter-overview" && <><div className="flex flex-col justify-between gap-4 md:flex-row md:items-end"><Header eyebrow="Talent intelligence" title="Recruiter workspace" caption="Find high-potential candidates and move conversations forward." icon={Search} /><Button type="button" onClick={() => setCreateRoleOpen(true)} className="h-10 rounded-xl bg-blue-500 px-4 font-bold text-white hover:bg-blue-600"><BriefcaseBusiness className="size-4" /> Create open role</Button></div><div className="grid gap-4 sm:grid-cols-3"><StatCard label="Candidate pool" value="2,418" detail="+124 this month" icon={UsersRound} tone="bg-blue-50 text-blue-600" /><StatCard label="Average match" value="82%" detail="Across your open roles" icon={Target} tone="bg-violet-50 text-violet-600" /><StatCard label="Interview requests" value="18" detail="6 awaiting response" icon={CalendarDays} tone="bg-amber-50 text-amber-600" /></div><section className={cardClass}><div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end"><div><h2 className="text-base font-bold text-slate-900">Candidate pool</h2><p className="mt-1 text-sm text-slate-500">Search and filter students by verified skill match.</p></div><button type="button" onClick={() => setCreateRoleOpen(true)} className="text-xs font-bold text-blue-600 hover:text-blue-700">Manage open roles <ArrowUpRight className="ml-1 inline size-3.5" /></button></div><div className="mt-6 grid gap-4 lg:grid-cols-3">{filteredCandidates.map((candidate) => <CandidateCard key={candidate.name} candidate={candidate} shortlisted={shortlisted.includes(candidate.name)} requested={requested.includes(candidate.name)} onResume={() => setSelectedCandidate(candidate)} onShortlist={() => toggleShortlist(candidate.name)} onInterview={() => requestInterview(candidate.name)} />)}</div></section></>}{createRoleOpen && <CreateRoleDialog form={roleForm} setForm={setRoleForm} onClose={() => setCreateRoleOpen(false)} onSubmit={createRole} />}{selectedCandidate && <ResumeDialog candidate={selectedCandidate} onClose={() => setSelectedCandidate(null)} />}</div>;
}

function TalentSearchControls({ query, skillFilter, minimumCgpa, minimumReadiness, setQuery, setSkillFilter, setMinimumCgpa, setMinimumReadiness }: { query: string; skillFilter: string; minimumCgpa: string; minimumReadiness: string; setQuery: (value: string) => void; setSkillFilter: (value: string) => void; setMinimumCgpa: (value: string) => void; setMinimumReadiness: (value: string) => void }) {
  return <div className="grid gap-3 rounded-2xl border border-blue-100 bg-blue-50/50 p-4 md:grid-cols-4"><label className="relative"><span className="mb-2 block text-xs font-bold text-slate-600">Search profiles</span><Search className="absolute left-3 top-[34px] size-4 text-slate-400" /><input aria-label="Search student profiles" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Name or role" className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-blue-400" /></label><label><span className="mb-2 block text-xs font-bold text-slate-600">Skills</span><input aria-label="Filter by skills" value={skillFilter} onChange={(event) => setSkillFilter(event.target.value)} placeholder="e.g. React, Python" className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-400" /></label><label><span className="mb-2 block text-xs font-bold text-slate-600">Minimum CGPA</span><select aria-label="Minimum CGPA" value={minimumCgpa} onChange={(event) => setMinimumCgpa(event.target.value)} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-bold text-slate-700 outline-none focus:border-blue-400"><option value="0">Any CGPA</option><option value="8">8.0+</option><option value="8.5">8.5+</option><option value="9">9.0+</option></select></label><label><span className="mb-2 block text-xs font-bold text-slate-600">Readiness score</span><select aria-label="Minimum readiness score" value={minimumReadiness} onChange={(event) => setMinimumReadiness(event.target.value)} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-bold text-slate-700 outline-none focus:border-blue-400"><option value="0">Any score</option><option value="75">75+</option><option value="85">85+</option><option value="90">90+</option></select></label></div>;
}

function OpenRolesView({ roles, onCreate }: { roles: OpenRole[]; onCreate: () => void }) {
  return <div className="space-y-6"><div className="flex flex-col justify-between gap-4 md:flex-row md:items-end"><Header eyebrow="Hiring pipeline" title="Open roles" caption="Track job postings, applicant volume, and hiring status." icon={BriefcaseBusiness} /><Button type="button" onClick={onCreate} className="h-10 rounded-xl bg-blue-500 px-4 font-bold text-white hover:bg-blue-600"><BriefcaseBusiness className="size-4" /> Create open role</Button></div><section className={cardClass}><div className="space-y-3">{roles.map((role) => <article key={role.id} className="rounded-2xl border border-slate-200 p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-sm font-bold text-slate-900">{role.title}</h2><p className="mt-1 text-xs text-slate-500">{role.department} · {role.packageCtc}</p></div><span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${role.status === "Open" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{role.status}</span></div><p className="mt-3 text-sm leading-6 text-slate-600">{role.description}</p><div className="mt-4 flex flex-wrap items-center gap-3 text-xs"><span className="rounded-lg bg-blue-50 px-2.5 py-2 font-bold text-blue-700">{role.applicants} applicants</span><span className="font-semibold text-slate-500">Required: {role.skills}</span></div></article>)}</div></section></div>;
}

function CampusVisitsView() {
  return <div className="space-y-6"><Header eyebrow="Campus calendar" title="Campus visits" caption="Scheduled interview drives and recruiting days at your partner campuses." icon={CalendarDays} /><section className={cardClass}><div className="grid gap-3">{campusVisits.map((visit) => <article key={`${visit.company}-${visit.date}`} className="flex flex-col gap-4 rounded-2xl border border-slate-200 p-4 md:flex-row md:items-center"><div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600"><CalendarDays className="size-5" /></div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="text-sm font-bold text-slate-900">{visit.company}</h2><span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${visit.status === "Confirmed" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{visit.status}</span></div><p className="mt-1 text-xs text-slate-500">{visit.focus} · {visit.location}</p></div><div className="text-left md:text-right"><p className="text-sm font-bold text-slate-800">{visit.date}</p><p className="mt-1 text-xs text-slate-500">{visit.time}</p></div></article>)}</div></section></div>;
}

function CreateRoleDialog({ form, setForm, onClose, onSubmit }: { form: { title: string; department: string; skills: string; packageCtc: string; description: string }; setForm: (form: { title: string; department: string; skills: string; packageCtc: string; description: string }) => void; onClose: () => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void }) {
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-labelledby="create-role-title"><form onSubmit={onSubmit} className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-600">Hiring pipeline</p><h2 id="create-role-title" className="mt-2 text-xl font-bold text-slate-900">Create open role</h2><p className="mt-1 text-sm text-slate-500">Add a role to your active hiring pipeline.</p></div><button type="button" aria-label="Close create role dialog" onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X className="size-4" /></button></div><div className="mt-6 grid gap-4 sm:grid-cols-2"><label><span className="mb-2 block text-xs font-bold text-slate-600">Job Title</span><input required aria-label="Job Title" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="e.g. Frontend Engineer" className="h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-50" /></label><label><span className="mb-2 block text-xs font-bold text-slate-600">Department</span><input required aria-label="Department" value={form.department} onChange={(event) => setForm({ ...form, department: event.target.value })} placeholder="e.g. Engineering" className="h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-50" /></label><label><span className="mb-2 block text-xs font-bold text-slate-600">Required Skills</span><input required aria-label="Required Skills" value={form.skills} onChange={(event) => setForm({ ...form, skills: event.target.value })} placeholder="React, TypeScript, APIs" className="h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-50" /></label><label><span className="mb-2 block text-xs font-bold text-slate-600">Package / CTC</span><input required aria-label="Package / CTC" value={form.packageCtc} onChange={(event) => setForm({ ...form, packageCtc: event.target.value })} placeholder="e.g. ₹18–24 LPA" className="h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-50" /></label><label className="sm:col-span-2"><span className="mb-2 block text-xs font-bold text-slate-600">Description</span><textarea required aria-label="Job Description" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Describe the role and what the candidate will work on." rows={4} className="w-full resize-none rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-50" /></label></div><div className="mt-6 flex justify-end gap-3"><Button type="button" variant="outline" onClick={onClose} className="h-10 rounded-xl border-slate-200 px-4 font-bold text-slate-600">Cancel</Button><Button type="submit" className="h-10 rounded-xl bg-blue-500 px-4 font-bold text-white hover:bg-blue-600">Publish role</Button></div></form></div>;
}

function ResumeDialog({ candidate, onClose }: { candidate: Candidate; onClose: () => void }) {
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-labelledby="resume-title"><div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"><div className="flex items-start justify-between gap-4"><div className="flex items-center gap-3"><div className={`flex size-12 items-center justify-center rounded-full text-sm font-bold text-white ${candidate.color}`}>{candidate.initials}</div><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-600">Resume preview</p><h2 id="resume-title" className="mt-1 text-xl font-bold text-slate-900">{candidate.name}</h2><p className="mt-1 text-sm text-slate-500">{candidate.role}</p></div></div><button type="button" aria-label="Close resume preview" onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X className="size-4" /></button></div><div className="mt-6 grid gap-3 sm:grid-cols-3"><div className="rounded-xl bg-slate-50 p-4"><p className="text-xs font-bold text-slate-400">Experience</p><p className="mt-2 text-sm font-semibold text-slate-800">{candidate.experience}</p></div><div className="rounded-xl bg-slate-50 p-4"><p className="text-xs font-bold text-slate-400">Top Skills</p><p className="mt-2 text-sm font-semibold text-slate-800">{candidate.skills}</p></div><div className="rounded-xl bg-slate-50 p-4"><p className="text-xs font-bold text-slate-400">Availability</p><p className="mt-2 text-sm font-semibold text-emerald-700">{candidate.availability}</p></div></div><div className="mt-5 rounded-xl border border-blue-100 bg-blue-50/50 p-4"><div className="flex items-center justify-between text-xs"><span className="font-bold text-slate-600">Readiness score</span><span className="font-bold text-blue-700">{candidate.readiness}/100</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-white"><div className="h-full rounded-full bg-blue-500" style={{ width: `${candidate.readiness}%` }} /></div><p className="mt-3 text-xs leading-5 text-slate-600">{candidate.name}&apos;s verified profile is ready for recruiter review.</p></div><div className="mt-6 flex justify-end"><a href="#download-resume" onClick={(event) => { event.preventDefault(); toast.success(`Preparing ${candidate.name}'s resume PDF`); }} className="inline-flex items-center gap-2 rounded-xl bg-blue-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-600"><Download className="size-4" /> Download PDF</a></div></div></div>;
}
