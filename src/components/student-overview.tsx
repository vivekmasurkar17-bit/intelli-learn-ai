"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useSupabaseQuery } from "@/hooks/use-supabase-query";
import { getStoredSession } from "@/lib/supabase";
import { ImprovementPlanModal } from "@/components/improvement-plan-modal";
import { ArrowUpRight, BookOpen, CalendarDays, GraduationCap, Sparkles, UserRound } from "lucide-react";

type SemesterRecord = { sgpa: number | null; attendance_percentage: number | null };
const cardClass = "rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/30 md:p-6";

function goTo(view: "attendance" | "student-analytics" | "courses" | "readiness") {
  window.history.replaceState({}, "", `/student#${view}`);
  window.dispatchEvent(new Event("workspace-view-changed"));
}

function MetricCard({ label, value, detail, icon: Icon, tone, view }: { label: string; value: string; detail: string; icon: typeof GraduationCap; tone: string; view: "attendance" | "student-analytics" | "courses" | "readiness" }) {
  return <div className={`${cardClass} transition hover:-translate-y-0.5 hover:shadow-md`}><div className="flex items-start justify-between"><span className={`flex size-10 items-center justify-center rounded-xl ${tone}`}><Icon className="size-5" /></span><button type="button" aria-label={`Open ${label}`} onClick={() => goTo(view)} className="rounded-lg p-1 text-slate-300 transition hover:bg-slate-100 hover:text-blue-600"><ArrowUpRight className="size-4" /></button></div><p className="mt-5 text-2xl font-bold tracking-tight text-slate-950">{value}</p><p className="mt-1 text-sm font-semibold text-slate-600">{label}</p><p className="mt-2 text-xs font-medium text-emerald-600">{detail}</p></div>;
}

export function ReadinessScoreCard() {
  const [improvementPlanOpen, setImprovementPlanOpen] = useState(false);
  return <section className={cardClass}><div><h2 className="text-base font-bold text-slate-900">Readiness score</h2><p className="mt-1 text-sm text-slate-500">How prepared you are for your next opportunity.</p></div><div className="mt-6 flex items-center gap-5"><div className="relative flex size-28 shrink-0 items-center justify-center rounded-full border-[12px] border-blue-500"><div className="flex flex-col items-center"><span className="text-2xl font-bold text-slate-900">86</span><span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">/ 100</span></div></div><div><p className="text-sm font-bold text-slate-800">Strong momentum</p><p className="mt-2 text-xs leading-5 text-slate-500">Your academic consistency and verified skills are trending above your cohort.</p><button type="button" onClick={() => setImprovementPlanOpen(true)} className="mt-3 text-xs font-bold text-blue-600 hover:text-blue-700">See improvement plan <ArrowUpRight className="ml-1 inline size-3.5" /></button></div></div>{improvementPlanOpen && <ImprovementPlanModal onClose={() => setImprovementPlanOpen(false)} />}</section>;
}

export function StudentOverview({ onProfile, onLearning, displayName }: { onProfile: () => void; onLearning: () => void; displayName: string }) {
  const session = getStoredSession();
  const semesterQuery = useSupabaseQuery<SemesterRecord[]>(session ? `semesters?student_id=eq.${encodeURIComponent(session.user.id)}&select=sgpa,attendance_percentage&order=semester_number.desc&limit=1` : "", [], { enabled: Boolean(session), intervalMs: 12000 });
  const latestSemester = semesterQuery.data[0];
  const currentCgpa = latestSemester?.sgpa?.toFixed(2) ?? "8.74";
  const attendance = latestSemester?.attendance_percentage ? `${latestSemester.attendance_percentage}%` : "92.4%";
  return <div className="space-y-6 pb-10"><section className="relative overflow-hidden rounded-2xl bg-slate-950 px-6 py-7 text-white shadow-xl shadow-slate-200/50 md:px-8 md:py-8"><div className="absolute right-[-40px] top-[-70px] size-60 rounded-full border-[28px] border-blue-500/10" /><div className="relative max-w-2xl"><div className="mb-4 inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-400/10 px-3 py-1.5 text-[11px] font-semibold text-blue-200"><Sparkles className="size-3.5" /> Student workspace</div><h1 className="text-2xl font-bold tracking-tight md:text-3xl">Good morning, {displayName} <span className="text-blue-400">✦</span></h1><p className="mt-3 text-sm leading-6 text-slate-400">Your learning plan is on track. Keep your momentum going with one focused action today.</p><div className="mt-6 flex flex-wrap gap-3"><Button onClick={onProfile} className="h-10 rounded-xl bg-blue-500 px-4 text-sm font-semibold text-white hover:bg-blue-400"><UserRound className="size-4" /> Update profile</Button><Button onClick={onLearning} variant="outline" className="h-10 rounded-xl border-slate-700 bg-transparent px-4 text-sm font-semibold text-slate-200 hover:bg-slate-800 hover:text-white">Open learning plan <ArrowUpRight className="size-4" /></Button></div></div></section><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><MetricCard label="Current CGPA" value={currentCgpa} detail="Live semester performance" icon={GraduationCap} tone="bg-violet-50 text-violet-600" view="student-analytics" /><MetricCard label="Attendance" value={attendance} detail="Live attendance record" icon={CalendarDays} tone="bg-emerald-50 text-emerald-600" view="attendance" /><MetricCard label="Active enrolled courses" value="06" detail="2 assignments this week" icon={BookOpen} tone="bg-blue-50 text-blue-600" view="courses" /><MetricCard label="AI learning readiness" value="86/100" detail="+8 points this month" icon={Sparkles} tone="bg-amber-50 text-amber-600" view="readiness" /></div></div>;
}
