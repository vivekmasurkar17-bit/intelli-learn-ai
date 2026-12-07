"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ProfileWorkspace as ControlledProfileWorkspace, type Certification, type ProfileValues as ControlledProfileValues } from "@/components/profile-workspace";
import { RoleDashboard } from "@/components/role-dashboards";
import { ApplicationsView } from "@/components/applications-view";
import { StudentAssignmentPortal } from "@/components/assignment-portal";
import { PhaseTwoGate } from "@/components/phase-two-gate";
import { NotificationsPopover } from "@/components/notifications-popover";
import { TeacherWorkspace, type TeacherView } from "@/components/teacher-workspace";
import { AttendanceWorkspace } from "@/components/attendance-workspace";
import { StudentAnalyticsWorkspace } from "@/components/student-analytics-workspace";
import { useSupabaseQuery } from "@/hooks/use-supabase-query";
import { useSupabaseRealtime, type RealtimeTable } from "@/hooks/use-supabase-realtime";
import { clearStoredSession, getDemoRole, getStoredSession, hasSupabaseConfig, supabaseRequest, type SupabaseSession } from "@/lib/supabase";
import { getSelectedLesson } from "@/lib/learning-paths";
import { getCurrentUser, getInitials, getRoleHomePath, isRouteAllowedForRole, resetClientSession, toDisplayRole } from "@/lib/current-user";
import {
  Activity,
  ArrowUpRight,
  Award,
  BarChart3,
  BookOpen,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  ClipboardCheck,
  Code2,
  ExternalLink,
  FileText,
  Github,
  GraduationCap,
  LayoutDashboard,
  Menu,
  Plus,
  Save,
  Search,
  Settings,
  Sparkles,
  Target,
  TrendingUp,
  UserCog,
  UserRound,
  UsersRound,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

type Role = "Student" | "Teacher" | "Placement Officer" | "Recruiter" | "Admin";
type View = "overview" | "profile" | "courses" | "attendance" | "student-analytics" | "readiness" | "applications" | "student-assignments" | "placement-students" | "placement-drives" | "placement-readiness" | "placement-companies" | "admin-users" | "admin-roles" | "admin-reports" | "admin-settings" | TeacherView;

type NavItem = {
  label: string;
  icon: LucideIcon;
  view?: View;
  phaseTwo?: boolean;
};

const roleItems: Record<Role, NavItem[]> = {
  Student: [
    { label: "Overview", icon: LayoutDashboard, view: "overview" },
    { label: "My profile", icon: UserRound, view: "profile" },
    { label: "Learning plan", icon: BookOpen, view: "courses", phaseTwo: true },
    { label: "Attendance", icon: CalendarDays, view: "attendance" },
    { label: "Student Analytics", icon: BarChart3, view: "student-analytics" },
    { label: "Career readiness", icon: Target, view: "readiness", phaseTwo: true },
    { label: "Applications", icon: BriefcaseBusiness, view: "applications" },
    { label: "Assignments", icon: ClipboardCheck, view: "student-assignments" },
  ],
  Teacher: [
    { label: "Overview", icon: LayoutDashboard, view: "overview" },
    { label: "My classes", icon: BookOpen, view: "teacher-classes" },
    { label: "Assignments", icon: ClipboardCheck, view: "teacher-assignments" },
    { label: "Student progress", icon: TrendingUp, view: "teacher-progress" },
    { label: "Attendance", icon: CalendarDays, view: "teacher-attendance" },
    { label: "Student Analytics", icon: BarChart3, view: "student-analytics" },
    { label: "Performance & focus", icon: BarChart3, view: "teacher-performance" },
    { label: "Resources", icon: FileText, view: "teacher-resources" },
  ],
  "Placement Officer": [
    { label: "Overview", icon: LayoutDashboard, view: "overview" },
    { label: "Student pool", icon: UsersRound, view: "placement-students" },
    { label: "Placement drives", icon: BriefcaseBusiness, view: "placement-drives" },
    { label: "Readiness insights", icon: BarChart3, view: "placement-readiness" },
    { label: "Partner companies", icon: Building2, view: "placement-companies" },
  ],
  Recruiter: [
    { label: "Overview", icon: LayoutDashboard, view: "overview" },
    { label: "Talent search", icon: Search, view: "recruiter-search" },
    { label: "Open roles", icon: BriefcaseBusiness, view: "recruiter-open-roles" },
    { label: "Shortlisted", icon: CheckCircle2, view: "recruiter-shortlisted" },
    { label: "Campus visits", icon: CalendarDays, view: "recruiter-campus-visits" },
  ],
  Admin: [
    { label: "Overview", icon: LayoutDashboard, view: "overview" },
    { label: "User directory", icon: UsersRound, view: "admin-users" },
    { label: "Role management", icon: UserCog, view: "admin-roles" },
    { label: "Reports", icon: BarChart3, view: "admin-reports" },
    { label: "System settings", icon: Settings, view: "admin-settings" },
  ],
};

const roleDescriptions: Record<Role, string> = {
  Student: "Your learning command center",
  Teacher: "Keep your cohorts moving forward",
  "Placement Officer": "Connect talent with opportunity",
  Recruiter: "Discover your next great hire",
  Admin: "Keep IntelliLearn running smoothly",
};

const metrics = [
  { label: "Profile completion", value: "82%", detail: "+12% this month", icon: UserRound, tone: "blue" },
  { label: "Current CGPA", value: "8.74", detail: "Top 12% of your batch", icon: TrendingUp, tone: "violet" },
  { label: "Learning streak", value: "14 days", detail: "Personal best: 21 days", icon: Activity, tone: "amber" },
  { label: "Skills verified", value: "08", detail: "2 assessments due", icon: Award, tone: "emerald" },
];

const subjects = [
  { name: "Data Structures & Algorithms", code: "CS301", score: 92, attendance: 96, color: "bg-blue-500" },
  { name: "Database Management Systems", code: "CS302", score: 88, attendance: 91, color: "bg-violet-500" },
  { name: "Operating Systems", code: "CS303", score: 84, attendance: 87, color: "bg-amber-500" },
  { name: "Machine Learning Foundations", code: "AI201", score: 90, attendance: 94, color: "bg-emerald-500" },
];

const recentActivity = [
  { title: "Completed SQL assessment", caption: "Database Management Systems", time: "Today, 10:42 AM", icon: CheckCircle2, tone: "text-emerald-600 bg-emerald-50" },
  { title: "Added a new certification", caption: "Google Data Analytics · Coursera", time: "Yesterday, 4:18 PM", icon: Award, tone: "text-amber-600 bg-amber-50" },
  { title: "Saved a career goal", caption: "Become a Machine Learning Engineer", time: "Monday, 9:30 AM", icon: Target, tone: "text-violet-600 bg-violet-50" },
];

const profileDefaults = {
  firstName: "Aarav",
  lastName: "Sharma",
  email: "aarav.sharma@university.edu",
  department: "Computer Science & Engineering",
  year: "3rd Year",
  semester: "Semester 6",
  cgpa: "8.74",
  skills: "Python, SQL, React, Machine Learning",
  interests: "Applied AI, product design, open source",
  goals: "Become a Machine Learning Engineer at a mission-driven company.",
  resume: "https://drive.google.com/aarav-resume",
  github: "github.com/aarav-sharma",
  leetcode: "leetcode.com/aaravcodes",
  designation: "Assistant Professor",
  employeeId: "FAC-2048",
  subjectsTaught: "Data Structures, Machine Learning",
  officeHours: "Monday–Friday, 2:00–4:00 PM",
  contactEmail: "faculty@university.edu",
  companyName: "Northstar AI",
  jobTitle: "Talent Acquisition Partner",
  industrySector: "Technology",
  workEmail: "recruiting@northstar.ai",
  officeLocation: "Bengaluru, India",
  hiringPreferences: "Software engineering, data, and product talent for campus roles.",
  adminId: "ADM-001",
  accessLevel: "Super Admin - Full System Access",
  securityClearance: "Verified · High",
  emergencyContact: "+91 90000 00000",
};

type ProfileValues = typeof profileDefaults;
type DbProfile = { id: string; full_name: string; email: string; role: string | null; department: string | null; academic_year: string | null; current_semester: number | null; cgpa: number | null; skills: string[] | null; interests: string[] | null; career_goals: string | null; resume_url: string | null; github_url: string | null; leetcode_url: string | null };

function roleFromValue(value: unknown): Role {
  return toDisplayRole(value);
}

function displayName(profile: ProfileValues) {
  return [profile.firstName.trim(), profile.lastName.trim()].filter(Boolean).join(" ") || "Learner";
}

function profileInitials(name: string) {
  const parts = name.split(/\s+/).filter(Boolean);
  return (parts.slice(0, 2).map((part) => part[0]).join("") || "U").toUpperCase();
}

function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div className="relative flex size-10 items-center justify-center rounded-xl bg-blue-500 text-white shadow-lg shadow-blue-950/25">
        <BookOpen className="size-[19px]" strokeWidth={2.4} />
        <Sparkles className="absolute -right-1 -top-1 size-3.5 text-blue-200" fill="currentColor" />
      </div>
      {!compact && (
        <div>
          <p className="text-[15px] font-bold tracking-tight text-white">IntelliLearn<span className="text-blue-400"> AI</span></p>
          <p className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.18em] text-slate-400">Learn with intent</p>
        </div>
      )}
    </div>
  );
}

function Sidebar({
  role,
  activeView,
  onNavigate,
  displayName,
  isOpen,
  onClose,
}: {
  role: Role;
  activeView: View;
  onNavigate: (view: View) => void;
  displayName: string;
  isOpen: boolean;
  onClose: () => void;
}) {
  return (
    <>
      {isOpen && <button aria-label="Close navigation" className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden" onClick={onClose} />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex h-screen w-[272px] flex-col overflow-y-auto bg-slate-950 px-4 py-5 text-white transition-transform duration-300 lg:translate-x-0 ${isOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex items-center justify-between px-2">
          <Logo />
          <button aria-label="Close navigation" onClick={onClose} className="rounded-lg p-2 text-slate-500 hover:bg-slate-800 hover:text-white lg:hidden"><X className="size-5" /></button>
        </div>

        <div className="mt-6 flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blue-500/15 text-xs font-bold text-blue-300">{profileInitials(displayName)}</div>
          <div className="min-w-0"><p className="truncate text-sm font-bold text-slate-100">{displayName}</p><p className="mt-1 text-xs font-semibold text-blue-300">{role} account</p></div>
        </div>

        <nav className="mt-8 flex-1 space-y-1" aria-label="Primary navigation">
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-600">Workspace</p>
          {roleItems[role].map(({ label, icon: Icon, view, phaseTwo }) => {
            const isActive = view === activeView;
            return (
              <button key={label} onClick={() => { if (view) { window.history.replaceState({}, "", `#${view}`); window.dispatchEvent(new Event("workspace-view-changed")); onNavigate(view); } }} className={`group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium transition ${isActive ? "bg-blue-500 text-white shadow-lg shadow-blue-950/25" : "text-slate-400 hover:bg-slate-900 hover:text-slate-100"}`}>
                <Icon className={`size-[18px] ${isActive ? "text-blue-100" : "text-slate-500 group-hover:text-slate-300"}`} />
                <span>{label}</span>
                {phaseTwo && <span className="ml-auto rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-300">Phase II</span>}
                {isActive && !phaseTwo && <span className="ml-auto size-1.5 rounded-full bg-white" />}
              </button>
            );
          })}
          <p className="mb-3 mt-8 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-600">Support</p>
          <a href="mailto:help@intellilearn.ai" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-400 transition hover:bg-slate-900 hover:text-slate-100"><CircleHelp className="size-[18px] text-slate-500" /> Help center</a>
        </nav>

      </aside>
    </>
  );
}

function Topbar({ role, onMenu, displayName, onProfile, onLogout }: { role: Role; onMenu: () => void; displayName: string; onProfile: () => void; onLogout: () => void }) {
  const [currentUser, setCurrentUser] = useState<ReturnType<typeof getCurrentUser>>(null);
  useEffect(() => { const sync = () => setCurrentUser(getCurrentUser()); sync(); window.addEventListener("current-user-changed", sync); return () => window.removeEventListener("current-user-changed", sync); }, []);
  const activeName = currentUser?.name || displayName;
  const initials = getInitials(activeName);
  return (
    <header className="relative z-40 flex h-[76px] items-center justify-between overflow-visible border-b border-slate-200/80 bg-white/90 px-5 backdrop-blur md:px-8">
      <div className="flex items-center gap-3">
        <button aria-label="Open navigation" onClick={onMenu} className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 lg:hidden"><Menu className="size-5" /></button>
        <div className="hidden items-center gap-2 text-sm text-slate-400 sm:flex"><span>Workspace</span><span className="text-slate-300">/</span><span className="font-medium text-slate-700">{role} dashboard</span></div>
        <p className="text-sm font-semibold text-slate-800 sm:hidden">{role} dashboard</p>
      </div>
      <div className="flex items-center gap-2 sm:gap-4">
        <span aria-label="Active role" className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-blue-700">Role: {role}</span>
        <div className="relative hidden w-52 lg:block"><Search className="absolute left-3 top-2.5 size-4 text-slate-400" /><input aria-label="Search" placeholder="Search anything..." className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white" /></div>
        <NotificationsPopover />
        <div className="hidden h-6 w-px bg-slate-200 sm:block" />
        <DropdownMenu><DropdownMenuTrigger asChild><button aria-label="Open user menu" className="flex items-center gap-2 rounded-xl p-1.5 pr-2 transition hover:bg-slate-100"><div className="flex size-8 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">{initials}</div><span className="hidden max-w-32 truncate text-sm font-semibold text-slate-700 md:block">{displayName}</span><ChevronDown className="hidden size-4 text-slate-400 md:block" /></button></DropdownMenuTrigger><DropdownMenuContent align="end" className="w-56 rounded-2xl border-slate-200 p-2"><DropdownMenuLabel className="px-3 py-2"><p className="font-bold text-slate-900">{displayName}</p><p className="mt-1 text-xs font-normal text-slate-500">{role} account</p></DropdownMenuLabel><DropdownMenuSeparator /><DropdownMenuItem onSelect={onProfile} className="rounded-xl px-3 py-2.5"><UserRound className="size-4" /> Profile Settings</DropdownMenuItem><DropdownMenuSeparator /><DropdownMenuItem onSelect={onLogout} className="rounded-xl px-3 py-2.5 text-red-600 focus:text-red-700"><ArrowUpRight className="size-4 rotate-90" /> Logout</DropdownMenuItem></DropdownMenuContent></DropdownMenu>
      </div>
    </header>
  );
}

function MetricCard({ metric }: { metric: typeof metrics[number] }) {
  const colorMap = { blue: "bg-blue-50 text-blue-600", violet: "bg-violet-50 text-violet-600", amber: "bg-amber-50 text-amber-600", emerald: "bg-emerald-50 text-emerald-600" };
  return <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/30 transition hover:-translate-y-0.5 hover:shadow-md"><div className="flex items-start justify-between"><div className={`flex size-10 items-center justify-center rounded-xl ${colorMap[metric.tone as keyof typeof colorMap]}`}><metric.icon className="size-5" /></div><ArrowUpRight className="size-4 text-slate-300" /></div><p className="mt-5 text-2xl font-bold tracking-tight text-slate-900">{metric.value}</p><p className="mt-1 text-sm font-medium text-slate-600">{metric.label}</p><p className="mt-2 text-xs font-medium text-emerald-600">{metric.detail}</p></div>;
}

function Overview({ role, onProfile }: { role: Role; onProfile: () => void }) {
  const isStudent = role === "Student";
  return <div className="space-y-6 pb-10">
    <section className="relative overflow-hidden rounded-2xl bg-slate-950 px-6 py-7 text-white shadow-xl shadow-slate-200/50 md:px-8 md:py-8">
      <div className="absolute right-[-34px] top-[-52px] size-56 rounded-full border-[28px] border-blue-500/10" /><div className="absolute bottom-[-80px] right-28 size-48 rounded-full border-[20px] border-indigo-400/10" />
      <div className="relative max-w-2xl"><div className="mb-4 inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-400/10 px-3 py-1.5 text-[11px] font-semibold text-blue-200"><Sparkles className="size-3.5" /> Personalized insight</div><h1 className="text-2xl font-bold tracking-tight md:text-3xl">Good morning, Aarav <span className="text-blue-400">✦</span></h1><p className="mt-3 max-w-xl text-sm leading-6 text-slate-400">{isStudent ? "You’re building strong momentum. Your profile is almost ready for the next opportunity — complete two more sections to stand out." : roleDescriptions[role] + ". Your workspace is ready with the latest activity and insights."}</p><div className="mt-6 flex flex-wrap gap-3"><Button onClick={onProfile} className="h-10 rounded-xl bg-blue-500 px-4 text-sm font-semibold text-white hover:bg-blue-400"><UserRound className="size-4" /> Update profile</Button><Button variant="outline" className="h-10 rounded-xl border-slate-700 bg-transparent px-4 text-sm font-semibold text-slate-200 hover:bg-slate-800 hover:text-white">View recommendations <ArrowUpRight className="size-4" /></Button></div></div>
    </section>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{metrics.map((metric) => <MetricCard key={metric.label} metric={metric} />)}</div>
    <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/30 md:p-6"><div className="flex items-start justify-between"><div><div className="flex items-center gap-2"><h2 className="text-base font-bold text-slate-900">Academic performance</h2><span className="rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-700">On track</span></div><p className="mt-1 text-sm text-slate-500">Semester 6 · Computer Science & Engineering</p></div><button className="flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-700">Full report <ArrowUpRight className="size-3.5" /></button></div><div className="mt-6 grid gap-6 sm:grid-cols-[150px_1fr] sm:items-center"><div className="relative mx-auto flex size-32 items-center justify-center rounded-full" style={{ background: "conic-gradient(#2563eb 0deg 315deg, #e8eef8 315deg 360deg)" }}><div className="flex size-[104px] flex-col items-center justify-center rounded-full bg-white"><span className="text-3xl font-bold tracking-tight text-slate-900">8.74</span><span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">CGPA</span></div></div><div className="space-y-4">{subjects.slice(0, 3).map((subject) => <div key={subject.code}><div className="mb-1.5 flex items-center justify-between text-xs"><span className="font-semibold text-slate-700">{subject.name}</span><span className="font-bold text-slate-900">{subject.score}%</span></div><div className="h-1.5 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${subject.color}`} style={{ width: `${subject.score}%` }} /></div></div>)}</div></div></section>
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/30 md:p-6"><div className="flex items-start justify-between"><div><h2 className="text-base font-bold text-slate-900">Recent activity</h2><p className="mt-1 text-sm text-slate-500">Your latest progress updates</p></div><button className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"><ArrowUpRight className="size-4" /></button></div><div className="mt-5 space-y-5">{recentActivity.map((item) => <div key={item.title} className="flex gap-3"><div className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${item.tone}`}><item.icon className="size-4" /></div><div className="min-w-0 flex-1"><p className="text-sm font-semibold text-slate-800">{item.title}</p><p className="mt-0.5 truncate text-xs text-slate-500">{item.caption}</p><p className="mt-1.5 text-[10px] font-medium text-slate-400">{item.time}</p></div></div>)}</div><button className="mt-5 w-full rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50">View all activity</button></section>
    </div>
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/30 md:p-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-base font-bold text-slate-900">Your semester at a glance</h2><p className="mt-1 text-sm text-slate-500">Subject performance and attendance for the current term.</p></div><button className="flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-700">Export report <ExternalLink className="size-3.5" /></button></div><div className="mt-5 overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm"><thead><tr className="border-b border-slate-100 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400"><th className="pb-3 font-bold">Subject</th><th className="pb-3 font-bold">Code</th><th className="pb-3 font-bold">Score</th><th className="pb-3 font-bold">Attendance</th><th className="pb-3 font-bold">Status</th></tr></thead><tbody>{subjects.map((subject) => <tr key={subject.code} className="border-b border-slate-50 last:border-0"><td className="py-4 font-semibold text-slate-800">{subject.name}</td><td className="py-4 font-medium text-slate-500">{subject.code}</td><td className="py-4 font-bold text-slate-800">{subject.score}%</td><td className="py-4 font-medium text-slate-600">{subject.attendance}%</td><td className="py-4"><span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700"><span className="size-1.5 rounded-full bg-emerald-500" />Good standing</span></td></tr>)}</tbody></table></div></section>
  </div>;
}

function Field({ label, name, register, type = "text", placeholder }: { label: string; name: keyof ProfileValues; register: ReturnType<typeof useForm<ProfileValues>>["register"]; type?: string; placeholder?: string }) {
  return <label className="block"><span className="mb-2 block text-xs font-bold text-slate-600">{label}</span><input type={type} placeholder={placeholder} {...register(name)} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-50" /></label>;
}

function ProfileWorkspace() {
  const [saved, setSaved] = useState(false);
  const { register, handleSubmit } = useForm<ProfileValues>({ defaultValues: profileDefaults });
  const onSubmit = () => { setSaved(true); window.setTimeout(() => setSaved(false), 2800); };
  return <div className="space-y-6 pb-10"><div className="flex flex-col justify-between gap-4 md:flex-row md:items-end"><div><div className="mb-2 flex items-center gap-2 text-xs font-semibold text-blue-600"><UserRound className="size-3.5" /> Student profile</div><h1 className="text-2xl font-bold tracking-tight text-slate-900">Profile management</h1><p className="mt-1.5 text-sm text-slate-500">Keep your academic identity current so IntelliLearn can personalize your next step.</p></div><div className="flex items-center gap-3"><span className="hidden text-xs font-medium text-slate-400 sm:block">Last saved 2 minutes ago</span><Button onClick={handleSubmit(onSubmit)} className="h-10 rounded-xl bg-blue-500 px-4 text-sm font-semibold text-white hover:bg-blue-600"><Save className="size-4" /> Save changes</Button></div></div>{saved && <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700"><CheckCircle2 className="size-4" /> Your profile changes have been saved successfully.</div>}<form onSubmit={handleSubmit(onSubmit)} className="grid gap-6 xl:grid-cols-[1fr_330px]"><div className="space-y-6"><section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/30 md:p-6"><div className="mb-6 flex items-center gap-3"><div className="flex size-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600"><UserRound className="size-5" /></div><div><h2 className="text-base font-bold text-slate-900">Personal details</h2><p className="text-xs text-slate-500">Your core profile information.</p></div></div><div className="grid gap-4 sm:grid-cols-2"><Field label="First name" name="firstName" register={register} /><Field label="Last name" name="lastName" register={register} /><Field label="University email" name="email" register={register} type="email" /><Field label="Department" name="department" register={register} /></div></section><section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/30 md:p-6"><div className="mb-6 flex items-center gap-3"><div className="flex size-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600"><GraduationCap className="size-5" /></div><div><h2 className="text-base font-bold text-slate-900">Academic record</h2><p className="text-xs text-slate-500">Help us understand your current progress.</p></div></div><div className="grid gap-4 sm:grid-cols-3"><Field label="Academic year" name="year" register={register} /><Field label="Current semester" name="semester" register={register} /><Field label="CGPA" name="cgpa" register={register} /></div></section><section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/30 md:p-6"><div className="mb-6 flex items-center gap-3"><div className="flex size-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600"><Target className="size-5" /></div><div><h2 className="text-base font-bold text-slate-900">Your direction</h2><p className="text-xs text-slate-500">Shape the recommendations you receive.</p></div></div><div className="space-y-4"><Field label="Skills" name="skills" register={register} /><Field label="Interests" name="interests" register={register} /><label className="block"><span className="mb-2 block text-xs font-bold text-slate-600">Career goal</span><textarea {...register("goals")} rows={3} className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-50" /></label></div></section></div><div className="space-y-6"><section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/30"><div className="flex items-center gap-3"><div className="flex size-11 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">AS</div><div><h2 className="text-sm font-bold text-slate-900">Aarav Sharma</h2><p className="mt-0.5 text-xs text-slate-500">Student · Class of 2026</p></div></div><div className="mt-5 border-t border-slate-100 pt-5"><div className="mb-2 flex items-center justify-between text-xs"><span className="font-semibold text-slate-600">Profile strength</span><span className="font-bold text-blue-600">82%</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full w-[82%] rounded-full bg-blue-500" /></div><p className="mt-3 text-xs leading-relaxed text-slate-500">Add a certification and one project to reach an excellent profile.</p></div></section><section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/30"><div className="mb-5 flex items-center gap-3"><div className="flex size-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"><ExternalLink className="size-5" /></div><div><h2 className="text-base font-bold text-slate-900">External profiles</h2><p className="text-xs text-slate-500">Let opportunities find you.</p></div></div><div className="space-y-4"><Field label="Resume URL" name="resume" register={register} type="url" /><div className="relative"><Github className="absolute left-3.5 top-[34px] size-4 text-slate-400" /><label className="block"><span className="mb-2 block text-xs font-bold text-slate-600">GitHub</span><input {...register("github")} className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 text-sm text-slate-800 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-50" /></label></div><div className="relative"><Code2 className="absolute left-3.5 top-[34px] size-4 text-slate-400" /><label className="block"><span className="mb-2 block text-xs font-bold text-slate-600">LeetCode</span><input {...register("leetcode")} className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 text-sm text-slate-800 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-50" /></label></div></div></section><button type="button" className="flex w-full items-center justify-between rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-left transition hover:border-blue-300 hover:bg-blue-50"><span className="flex items-center gap-3"><span className="flex size-9 items-center justify-center rounded-xl bg-white text-slate-500 shadow-sm"><Plus className="size-4" /></span><span><span className="block text-sm font-bold text-slate-700">Add certifications</span><span className="mt-0.5 block text-xs text-slate-500">Showcase what you’ve earned.</span></span></span><ArrowUpRight className="size-4 text-slate-400" /></button></div></form></div>;
}

export default function Home() {
  useSupabaseRealtime(["assignments", "assignment_submissions", "targeted_materials", "note_requests", "notifications"].map((table) => ({ table: table as RealtimeTable })), (table, payload) => {
    window.dispatchEvent(new CustomEvent("supabase-realtime-update", { detail: { table, payload } }));
  });
  const [role, setRole] = useState<Role>("Student");
  const [activeView, setActiveView] = useState<View>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profile, setProfile] = useState<ControlledProfileValues>(profileDefaults);
  const [certifications, setCertifications] = useState<Certification[]>([]);
  const [learningLessonId, setLearningLessonId] = useState("complexity");
  const [profileSaved, setProfileSaved] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileErrors, setProfileErrors] = useState<Partial<Record<keyof ControlledProfileValues, boolean>>>({});
  const [profileRemoteHydrated, setProfileRemoteHydrated] = useState(false);
  const [session, setSession] = useState<SupabaseSession | null>(null);
  const [demoRole, setDemoRole] = useState<string | null>(null);
  const [clientReady, setClientReady] = useState(false);
  const [authResolved, setAuthResolved] = useState(false);
  useEffect(() => {
    const syncSelectedLesson = () => setLearningLessonId(getSelectedLesson());
    syncSelectedLesson();
    window.addEventListener("learning-path-selected", syncSelectedLesson);
    return () => window.removeEventListener("learning-path-selected", syncSelectedLesson);
  }, []);
  useEffect(() => {
    const syncViewFromHash = () => {
      const hash = window.location.hash.slice(1) as View;
      if (hash && roleItems[role]?.some((item) => item.view === hash)) setActiveView(hash);
    };
    syncViewFromHash();
    window.addEventListener("workspace-view-changed", syncViewFromHash);
    return () => window.removeEventListener("workspace-view-changed", syncViewFromHash);
  }, [role]);
  const profilePath = session ? `profiles?id=eq.${encodeURIComponent(session.user.id)}&select=*` : "";
  const profileQuery = useSupabaseQuery<DbProfile[]>(profilePath, [], { enabled: Boolean(session), intervalMs: 12000 });
  const isDemoMode = !clientReady || Boolean(demoRole) || !session;
  const assignedRole = roleFromValue(profileQuery.data[0]?.role ?? session?.user.user_metadata?.role ?? demoRole);
  const currentDisplayName = displayName(profile);

  useEffect(() => {
    const currentUser = getCurrentUser();
    const storedSession = getStoredSession();
    const storedDemoRole = getDemoRole();
    const path = window.location.pathname;
    const hasSession = Boolean(currentUser || storedSession || storedDemoRole);
    if (!hasSession) {
      window.location.replace("/auth/login");
      return;
    }
    const activeRole = roleFromValue(currentUser?.role ?? storedSession?.user.user_metadata?.role ?? storedDemoRole);
    const rolePath = getRoleHomePath(activeRole, activeRole === "Admin" ? "#admin-users" : "#overview");
    if (path === "/") {
      window.location.replace(rolePath);
      return;
    }
    if (!isRouteAllowedForRole(path, activeRole)) {
      window.location.replace(rolePath);
      return;
    }
    setRole(activeRole);
    setAuthResolved(true);
  }, []);

  useEffect(() => {
    const syncClientSession = () => {
      setSession(getStoredSession());
      setDemoRole(getDemoRole());
      setClientReady(true);
    };
    syncClientSession();
    window.addEventListener("supabase-session-changed", syncClientSession);
    return () => window.removeEventListener("supabase-session-changed", syncClientSession);
  }, []);

  useEffect(() => {
    const currentUser = window.localStorage.getItem("intellilearn-current-user");
    if (currentUser) {
      try {
        const user = JSON.parse(currentUser) as { name?: string; email?: string; department?: string };
        const [firstName, ...lastNameParts] = (user.name ?? "").trim().split(/\s+/);
        setProfile((current) => ({ ...current, firstName: firstName || current.firstName, lastName: lastNameParts.join(" ") || current.lastName, email: user.email || current.email, department: user.department || current.department }));
      } catch {
        window.localStorage.removeItem("intellilearn-current-user");
      }
    }
    const storedProfile = window.localStorage.getItem("intellilearn-profile");
    if (storedProfile) {
      try {
        setProfile({ ...profileDefaults, ...(JSON.parse(storedProfile) as Partial<ControlledProfileValues>) });
      } catch {
        window.localStorage.removeItem("intellilearn-profile");
      }
    }
    const storedCertifications = window.localStorage.getItem("intellilearn-certifications");
    if (storedCertifications) {
      try {
        setCertifications(JSON.parse(storedCertifications) as Certification[]);
      } catch {
        window.localStorage.removeItem("intellilearn-certifications");
      }
    }
  }, []);

  useEffect(() => {
    const remoteProfile = profileQuery.data[0];
    if (!remoteProfile || profileRemoteHydrated) return;
    const [firstName, ...lastNameParts] = remoteProfile.full_name.trim().split(/\\s+/);
    setProfile((current) => ({ ...current, firstName: firstName || current.firstName, lastName: lastNameParts.join(" ") || current.lastName, email: remoteProfile.email || current.email, department: remoteProfile.department || current.department, year: remoteProfile.academic_year || current.year, semester: remoteProfile.current_semester ? `Semester ${remoteProfile.current_semester}` : current.semester, cgpa: remoteProfile.cgpa?.toString() ?? current.cgpa, skills: remoteProfile.skills?.join(", ") ?? current.skills, interests: remoteProfile.interests?.join(", ") ?? current.interests, goals: remoteProfile.career_goals ?? current.goals, resume: remoteProfile.resume_url ?? current.resume, github: remoteProfile.github_url ?? current.github, leetcode: remoteProfile.leetcode_url ?? current.leetcode }));
    setProfileRemoteHydrated(true);
  }, [profileQuery.data, profileRemoteHydrated]);

  useEffect(() => {
    if (demoRole) {
      setRole(roleFromValue(demoRole));
    }
  }, [demoRole]);

  useEffect(() => {
    if (clientReady && !isDemoMode) {
      setRole(assignedRole);
    }
  }, [assignedRole, clientReady, isDemoMode]);

  const handleProfileChange = (field: keyof ControlledProfileValues, value: string) => {
    setProfile((current) => ({ ...current, [field]: value }));
    setProfileErrors((current) => ({ ...current, [field]: false }));
    setProfileSaved(false);
  };
  const handleAddCertification = (certification: Omit<Certification, "id">) => {
    const nextCertifications = [{ ...certification, id: `certification-${Date.now()}` }, ...certifications];
    setCertifications(nextCertifications);
    window.localStorage.setItem("intellilearn-certifications", JSON.stringify(nextCertifications));
    toast.success("Certification added to your profile");
  };
  const handleSaveProfile = async () => {
    const nextErrors = {
      firstName: !profile.firstName.trim(),
      lastName: !profile.lastName.trim(),
      department: !profile.department.trim(),
      cgpa: !profile.cgpa.trim(),
    };
    if (Object.values(nextErrors).some(Boolean)) {
      setProfileErrors(nextErrors);
      setProfileSaved(false);
      toast.error("Please fill in all required fields");
      return;
    }
    setProfileErrors({});
    setProfileSaving(true);
    window.localStorage.setItem("intellilearn-profile", JSON.stringify(profile));

    if (hasSupabaseConfig && session) {
      const semesterNumber = Number(profile.semester.replace(/\D/g, "")) || null;
      try {
        await supabaseRequest(`profiles?id=eq.${encodeURIComponent(session.user.id)}`, {
          method: "PATCH",
          headers: { Prefer: "return=minimal" },
          body: JSON.stringify({
            full_name: `${profile.firstName} ${profile.lastName}`.trim(),
            department: profile.department,
            academic_year: profile.year,
            current_semester: semesterNumber,
            cgpa: Number(profile.cgpa) || null,
            skills: profile.skills.split(",").map((skill) => skill.trim()).filter(Boolean),
            interests: profile.interests.split(",").map((interest) => interest.trim()).filter(Boolean),
            career_goals: profile.goals,
            resume_url: profile.resume,
            github_url: profile.github,
            leetcode_url: profile.leetcode,
            updated_at: new Date().toISOString(),
          }),
        });
        toast.success("Profile saved to Supabase");
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Failed to save profile to Supabase");
      }
      await profileQuery.refresh();
    } else {
      toast.success("Profile saved locally");
    }

    setProfileSaving(false);
    setProfileSaved(true);
    window.setTimeout(() => setProfileSaved(false), 2800);
  };
  const handleLogout = () => {
    clearStoredSession();
    resetClientSession();
    setProfile(profileDefaults);
    setCertifications([]);
    setProfileSaved(false);
    setProfileErrors({});
    toast.success("Signed out successfully");
    window.location.href = "/auth/login";
  };
  if (!authResolved) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6">
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
          <span className="size-4 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
          <span className="text-sm font-semibold text-slate-700">Verifying workspace session…</span>
        </div>
      </div>
    );
  }
  return <div className="flex h-screen overflow-hidden bg-slate-50"><Sidebar role={role} activeView={activeView} onNavigate={(view) => { setActiveView(view); setSidebarOpen(false); }} displayName={currentDisplayName} isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} /><div className="flex min-w-0 flex-1 flex-col lg:ml-[272px]"><Topbar role={role} onMenu={() => setSidebarOpen(true)} displayName={currentDisplayName} onProfile={() => setActiveView("profile")} onLogout={handleLogout} /><main className="min-h-0 flex-1 overflow-y-auto"><div className="mx-auto w-full max-w-[1440px] px-5 py-7 md:px-8 md:py-9">{activeView === "overview" ? <RoleDashboard role={role} displayName={currentDisplayName} onProfile={() => setActiveView("profile")} onLearning={(lessonId) => { setLearningLessonId(lessonId ?? "complexity"); setActiveView("courses"); }} /> : activeView === "profile" ? <ControlledProfileWorkspace role={role === "Teacher" || role === "Recruiter" ? role : "Student"} values={profile} certifications={certifications} onChange={handleProfileChange} onSave={handleSaveProfile} onAddCertification={handleAddCertification} saved={profileSaved} saving={profileSaving} errors={profileErrors} /> : activeView === "courses" ? <PhaseTwoGate title="Personalized AI Learning & AI Tutor" description="Adaptive learning paths, interactive AI Tutor guidance, and AI Student Journey Memory are scheduled for Phase II." modules={["AI Semester Progression Engine", "Personalized AI Learning", "AI Tutor", "AI Student Journey Memory"]} onBack={() => setActiveView("overview")} /> : activeView === "readiness" ? <PhaseTwoGate title="Career Readiness & Skill Gap Analysis" description="Skill Gap Analysis, Career Guidance, Project/Hackathon Recommender, Internship/Placement Recommendations, and Company Knowledge Base are scheduled for Phase II." modules={["Skill Gap Analysis", "Career Guidance", "Project/Hackathon Recommender", "Internship/Placement Recommendation", "Company Knowledge Base", "Student Growth Tracker"]} onBack={() => setActiveView("overview")} /> : activeView === "applications" ? <ApplicationsView /> : <TeacherWorkspace view={activeView} />}</div></main></div></div>;
}
