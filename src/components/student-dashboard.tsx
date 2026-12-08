"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useSupabaseQuery } from "@/hooks/use-supabase-query";
import { getStoredSession, hasSupabaseConfig, supabaseRequest } from "@/lib/supabase";
import { createNotification } from "@/lib/notifications";
import { ImprovementPlanModal } from "@/components/improvement-plan-modal";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  Clock3,
  Download,
  FileText,
  GraduationCap,
  Link2,
  MessageSquareText,
  PlayCircle,
  Sparkles,
  Target,
  UserRound,
  X,
} from "lucide-react";
import { getMaterials, saveRequest, type MentorshipMaterial } from "@/lib/mentorship-store";

type StudentProfileRow = {
  student_id?: string;
  id?: string;
  user_id: string;
  semester?: number | null;
  cgpa?: number | null;
};

type AcademicRecordRow = {
  record_id?: string;
  id?: string;
  student_id?: string;
  subject_id?: string | null;
  subject_name?: string | null;
  marks?: number | null;
  max_marks?: number | null;
  attendance?: number | null;
  created_at?: string | null;
  subjects?: { subject_name?: string | null } | null;
};

type PredictionRow = {
  prediction_id?: string;
  id?: string;
  predicted_score?: number | null;
  performance_status?: string | null;
  prediction_date?: string | null;
};

type WeakAreaRow = {
  weak_area_id?: string;
  id?: string;
  subject_id?: string | null;
  performance_gap?: number | null;
  topic?: string | null;
};

type TargetedMaterialRecord = {
  id: string;
  student_id: string | null;
  subject: string;
  title: string;
  material_type?: string | null;
  type?: string | null;
  resource_url?: string | null;
  url?: string | null;
  teacher_name?: string | null;
  sender?: string | null;
  description?: string | null;
  created_at?: string | null;
};

type LiveSubjectSummary = {
  subject: string;
  mark: number;
  attendance: number;
  createdAt?: string | null;
};

type ActivityCategory = "Academic Records" | "Predictions" | "Weak Areas";
type Activity = {
  id: string;
  category: ActivityCategory;
  title: string;
  detail: string;
  time: string;
  icon: typeof ClipboardCheck;
  color: string;
};

const cardClass = "rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/30 md:p-6";

function normalizeMaterialType(material: TargetedMaterialRecord): MentorshipMaterial["type"] {
  const raw = `${material.material_type ?? material.type ?? "Note"}`.toLowerCase();
  return raw.includes("video") ? "Video" : raw.includes("link") ? "Link" : "Note";
}

function SectionTitle({ title, caption, action, onAction }: { title: string; caption: string; action?: string; onAction?: () => void }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-base font-bold text-slate-900">{title}</h2>
        <p className="mt-1 text-sm text-slate-500">{caption}</p>
      </div>
      {action && (
        <button type="button" onClick={onAction} className="flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-700">
          {action}
          <ArrowUpRight className="size-3.5" />
        </button>
      )}
    </div>
  );
}

function ActivityHistory({
  items,
  onClose,
  onOpenProfile,
}: {
  items: Activity[];
  onClose: () => void;
  onOpenProfile: () => void;
}) {
  const [filter, setFilter] = useState<"All activity" | ActivityCategory>("All activity");
  const filteredActivities = useMemo(
    () => (filter === "All activity" ? items : items.filter((activity) => activity.category === filter)),
    [filter, items]
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-labelledby="activity-history-title">
      <div className="max-h-[min(760px,calc(100vh-32px))] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl md:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-blue-600">
              <Clock3 className="size-4" /> Academic timeline
            </p>
            <h2 id="activity-history-title" className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
              Activity history
            </h2>
            <p className="mt-1 text-sm text-slate-500">Live updates from your recorded marks, predictions, and weak-area checks.</p>
          </div>
          <button
            type="button"
            aria-label="Close activity history"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="size-5" />
          </button>
        </div>

        <label className="mt-6 block">
          <span className="mb-2 block text-xs font-bold text-slate-600">Filter activity</span>
          <select
            aria-label="Activity filter"
            value={filter}
            onChange={(event) => setFilter(event.target.value as "All activity" | ActivityCategory)}
            className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-700 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-50"
          >
            <option>All activity</option>
            <option>Academic Records</option>
            <option>Predictions</option>
            <option>Weak Areas</option>
          </select>
        </label>

        <div className="mt-6 space-y-3">
          {filteredActivities.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
              No recorded activity yet. Add your subject marks in My Profile to populate your timeline.
            </p>
          ) : (
            filteredActivities.map((activity) => {
              const Icon = activity.icon;
              return (
                <button
                  type="button"
                  key={activity.id}
                  onClick={() => {
                    onClose();
                    onOpenProfile();
                  }}
                  className="group flex w-full items-start gap-4 rounded-2xl border border-slate-100 p-4 text-left transition hover:border-blue-200 hover:bg-blue-50/50"
                >
                  <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${activity.color}`}>
                    <Icon className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-800">{activity.title}</span>
                      <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{activity.category}</span>
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-slate-500">{activity.detail}</span>
                    <span className="mt-2 flex items-center gap-1 text-[11px] font-semibold text-slate-400">
                      {activity.time} <ArrowRight className="size-3 text-blue-500 opacity-0 transition group-hover:opacity-100" />
                    </span>
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

export function PerformanceAndMentorship() {
  const [requestSubject, setRequestSubject] = useState<string | null>(null);
  const [topic, setTopic] = useState("");
  const session = getStoredSession();
  const canQuery = Boolean(session && hasSupabaseConfig);

  const profileQuery = useSupabaseQuery<StudentProfileRow[]>(
    canQuery ? `student_profiles?user_id=eq.${encodeURIComponent(session!.user.id)}&select=*&limit=1` : "",
    [],
    { enabled: canQuery, intervalMs: 15000 }
  );
  const studentKey = profileQuery.data[0]?.student_id ?? profileQuery.data[0]?.id ?? session?.user.id ?? "";

  const recordsQuery = useSupabaseQuery<AcademicRecordRow[]>(
    canQuery && studentKey
      ? `academic_records?student_id=eq.${encodeURIComponent(studentKey)}&select=*,subjects(subject_name)&order=created_at.desc`
      : "",
    [],
    { enabled: Boolean(canQuery && studentKey), intervalMs: 12000 }
  );

  const liveMarks = useMemo<LiveSubjectSummary[]>(() => {
    return recordsQuery.data.map((row, idx) => {
      const rawMarks = Number(row.marks ?? 0);
      const maxMarks = Number(row.max_marks ?? 100) || 100;
      const pct = Math.min(100, Math.max(0, Math.round((rawMarks / maxMarks) * 100)));
      const subjectLabel =
        row.subjects?.subject_name ?? row.subject_name ?? (row.subject_id ? `Subject ${row.subject_id.slice(0, 6)}` : `Subject ${idx + 1}`);
      return {
        subject: subjectLabel,
        mark: pct,
        attendance: Math.round(Number(row.attendance ?? 0)),
        createdAt: row.created_at,
      };
    });
  }, [recordsQuery.data]);

  const materialPath = canQuery
    ? `targeted_materials?or=(student_id.eq.${encodeURIComponent(session!.user.id)},student_id.is.null)&select=*&order=created_at.desc`
    : "";
  const materialQuery = useSupabaseQuery<TargetedMaterialRecord[]>(materialPath, [], { enabled: canQuery, intervalMs: 10000 });

  const [materialSubject, setMaterialSubject] = useState("All subjects");
  const [materialType, setMaterialType] = useState("All types");
  const [materials, setMaterials] = useState<MentorshipMaterial[]>([]);

  useEffect(() => {
    const syncMaterials = () => {
      const localMaterials = getMaterials();
      const remoteMaterials = materialQuery.data.map((material) => ({
        id: material.id,
        student: material.student_id ?? "Whole class",
        subject: material.subject,
        title: material.title,
        type: normalizeMaterialType(material),
        url: material.resource_url ?? material.url ?? "#",
        sender: material.teacher_name ?? material.sender ?? "Teacher",
        createdAt: material.created_at ? new Date(material.created_at).toLocaleDateString() : "Recently",
      }));
      setMaterials([...remoteMaterials, ...localMaterials.filter((local) => !remoteMaterials.some((remote) => remote.id === local.id))]);
    };
    syncMaterials();
    window.addEventListener("mentorship-updated", syncMaterials);
    return () => window.removeEventListener("mentorship-updated", syncMaterials);
  }, [materialQuery.data]);

  const filteredMaterials = materials.filter(
    (material) =>
      (materialSubject === "All subjects" || material.subject.trim().toLowerCase() === materialSubject.trim().toLowerCase()) &&
      (materialType === "All types" || material.type.toLowerCase() === materialType.toLowerCase())
  );

  const sendRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!requestSubject || !topic.trim()) return;
    const requestTopic = topic.trim();
    const rawName = session?.user.user_metadata?.full_name;
const studentName = typeof rawName === "string" && rawName.trim() ? rawName : session?.user.email ?? "Student";
    saveRequest({
      id: `request-${Date.now()}`,
      student: studentName,
      subject: requestSubject,
      topic: requestTopic,
      status: "Open",
      createdAt: "Just now",
    });
    if (hasSupabaseConfig) {
      const teacherRows = await supabaseRequest<Array<{ id: string }>>(`users?role=in.(teacher,Teacher)&select=id&limit=1`).catch(() => []);
      const teacherId = teacherRows[0]?.id;
      if (teacherId) {
        await createNotification({
          userId: teacherId,
          title: "New Personal Note Request",
          message: `${studentName} requested personal notes for ${requestSubject}: ${requestTopic}`,
          actionUrl: "/teacher#teacher-performance",
        }).catch(() => undefined);
      }
    }
    toast.success(`Request sent for ${requestSubject}`);
    setRequestSubject(null);
    setTopic("");
  };

  return (
    <>
      <section className={cardClass}>
        <SectionTitle title="My Marks & Performance" caption="Live subject percentages and attendance from your academic records." />
        {liveMarks.length === 0 ? (
          <p className="mt-5 rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
            No student academic records found yet. Add your subject marks in My profile.
          </p>
        ) : (
          <div className="mt-5 grid gap-3 md:grid-cols-2">
            {liveMarks.map((item) => (
              <article key={item.subject} className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{item.subject}</h3>
                    <p className="mt-1 text-xs text-slate-500">Attendance: {item.attendance}%</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${item.mark >= 60 ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                    {item.mark}%
                  </span>
                </div>
                <div className="mt-4 h-2 rounded-full bg-slate-200">
                  <div className="h-full rounded-full bg-blue-500" style={{ width: `${item.mark}%` }} />
                </div>
                <div className="mt-3 flex items-center justify-between text-xs">
                  <span className="text-slate-500">Target benchmark <strong className="text-slate-700">60%</strong></span>
                  <span className="font-bold text-slate-700">{item.mark >= 60 ? `+${item.mark - 60}% above target` : `${60 - item.mark}% gap`}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setRequestSubject(item.subject)}
                  className="mt-4 flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-700"
                >
                  <MessageSquareText className="size-3.5" /> Ask Teacher for Personal Notes
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className={cardClass}>
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <SectionTitle title="Personalized Study Material" caption="Notes, PDFs, and videos shared directly by your teachers." />
          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Filter materials by subject"
              value={materialSubject}
              onChange={(event) => setMaterialSubject(event.target.value)}
              className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700"
            >
              <option>All subjects</option>
              {liveMarks.map((mark) => (
                <option key={mark.subject}>{mark.subject}</option>
              ))}
            </select>
            <select
              aria-label="Filter materials by type"
              value={materialType}
              onChange={(event) => setMaterialType(event.target.value)}
              className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700"
            >
              <option>All types</option>
              <option>Note</option>
              <option>Video</option>
              <option>Link</option>
            </select>
          </div>
        </div>
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          {filteredMaterials.map((material) => {
            const Icon = material.type === "Video" ? PlayCircle : material.type === "Link" ? Link2 : FileText;
            return (
              <article key={material.id} className="flex items-start gap-3 rounded-2xl border border-slate-100 p-4">
                <span
                  className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${
                    material.type === "Video" ? "bg-rose-50 text-rose-600" : material.type === "Link" ? "bg-violet-50 text-violet-600" : "bg-blue-50 text-blue-600"
                  }`}
                >
                  <Icon className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate text-sm font-bold text-slate-900">{material.title}</h3>
                    <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-600">{material.type}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {material.subject} · {material.sender} · {material.createdAt}
                  </p>
                  <a
                    href={material.url}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => setMaterials(getMaterials())}
                    className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-700"
                  >
                    {material.type === "Video" ? "Watch video" : "Open material"} {material.type === "Note" && <Download className="size-3.5" />}
                  </a>
                </div>
              </article>
            );
          })}
        </div>
        {filteredMaterials.length === 0 && (
          <p className="mt-5 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">No study materials shared yet.</p>
        )}
      </section>

      {requestSubject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
          <form onSubmit={sendRequest} className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-600">Direct mentorship</p>
                <h2 className="mt-2 text-xl font-bold text-slate-900">Ask for {requestSubject} notes</h2>
                <p className="mt-1 text-sm text-slate-500">Tell your teacher which topic you want to revise.</p>
              </div>
              <button
                type="button"
                aria-label="Close request dialog"
                onClick={() => setRequestSubject(null)}
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-100"
              >
                <X className="size-5" />
              </button>
            </div>
            <label className="mt-6 block">
              <span className="mb-2 block text-xs font-bold text-slate-600">Topic or request</span>
              <textarea
                value={topic}
                onChange={(event) => setTopic(event.target.value)}
                rows={5}
                placeholder="e.g. Need practice questions and notes for unit 3."
                className="w-full resize-none rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-50"
              />
            </label>
            <div className="mt-5 flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setRequestSubject(null)} className="rounded-xl font-bold">
                Cancel
              </Button>
              <Button type="submit" disabled={!topic.trim()} className="rounded-xl bg-blue-500 font-bold text-white hover:bg-blue-600 disabled:opacity-50">
                Send request
              </Button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

export function StudentStudyMaterials() {
  return (
    <div className="space-y-6 pb-10">
      <div>
        <p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-blue-600">
          <BookOpen className="size-4" /> Student library
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-950 md:text-3xl">Study Materials</h1>
        <p className="mt-2 text-sm text-slate-500">Read-only lecture notes, videos, and reference links shared directly by your teachers.</p>
      </div>
      <PerformanceAndMentorship />
    </div>
  );
}

export function StudentDashboard({
  onProfile,
  onLearning,
  displayName,
}: {
  onProfile: () => void;
  onLearning: (lessonId?: string) => void;
  displayName: string;
}) {
  const session = getStoredSession();
  const canQuery = Boolean(session && hasSupabaseConfig);

  const profileQuery = useSupabaseQuery<StudentProfileRow[]>(
    canQuery ? `student_profiles?user_id=eq.${encodeURIComponent(session!.user.id)}&select=*&limit=1` : "",
    [],
    { enabled: canQuery, intervalMs: 15000 }
  );
  const profile = profileQuery.data[0];
  const studentKey = profile?.student_id ?? profile?.id ?? session?.user.id ?? "";

  const recordsQuery = useSupabaseQuery<AcademicRecordRow[]>(
    canQuery && studentKey
      ? `academic_records?student_id=eq.${encodeURIComponent(studentKey)}&select=*,subjects(subject_name)&order=created_at.desc`
      : "",
    [],
    { enabled: Boolean(canQuery && studentKey), intervalMs: 12000 }
  );

  const predictionQuery = useSupabaseQuery<PredictionRow[]>(
    canQuery && studentKey
      ? `performance_predictions?student_id=eq.${encodeURIComponent(studentKey)}&select=*&order=prediction_date.desc&limit=1`
      : "",
    [],
    { enabled: Boolean(canQuery && studentKey), intervalMs: 15000 }
  );

  const weakAreasQuery = useSupabaseQuery<WeakAreaRow[]>(
    canQuery && studentKey
      ? `weak_areas?student_id=eq.${encodeURIComponent(studentKey)}&select=*&order=performance_gap.desc`
      : "",
    [],
    { enabled: Boolean(canQuery && studentKey), intervalMs: 15000 }
  );

  const records = recordsQuery.data;
  const latestPrediction = predictionQuery.data[0];
  const weakAreas = weakAreasQuery.data;

  const currentCgpa = profile?.cgpa != null ? Number(profile.cgpa).toFixed(2) : "0.00";

  const avgAttendance = useMemo(() => {
    const valid = records.map((r) => r.attendance).filter((v): v is number => typeof v === "number" && !Number.isNaN(v));
    if (valid.length === 0) return "0%";
    const mean = valid.reduce((sum, val) => sum + val, 0) / valid.length;
    return `${mean.toFixed(1)}%`;
  }, [records]);

  const subjectCount = String(records.length).padStart(2, "0");

  const readinessScore = useMemo(() => {
    if (latestPrediction?.predicted_score != null) {
      return Math.min(100, Math.max(0, Math.round(Number(latestPrediction.predicted_score))));
    }
    if (records.length === 0) return 0;
    const pcts = records.map((r) => {
      const m = Number(r.marks ?? 0);
      const max = Number(r.max_marks ?? 100) || 100;
      return (m / max) * 100;
    });
    return Math.round(pcts.reduce((sum, v) => sum + v, 0) / pcts.length);
  }, [latestPrediction, records]);

  const liveActivities = useMemo<Activity[]>(() => {
    const list: Activity[] = [];
    records.forEach((row, idx) => {
      const subjectLabel = row.subjects?.subject_name ?? row.subject_name ?? `Subject ${idx + 1}`;
      list.push({
        id: `rec-${row.record_id ?? row.id ?? idx}`,
        category: "Academic Records",
        title: `Recorded ${subjectLabel}`,
        detail: `Marks: ${row.marks ?? 0}/${row.max_marks ?? 100} · Attendance: ${row.attendance ?? 0}%`,
        time: row.created_at ? new Date(row.created_at).toLocaleDateString() : "Saved",
        icon: ClipboardCheck,
        color: "bg-blue-50 text-blue-600",
      });
    });
    if (latestPrediction) {
      list.push({
        id: `pred-${latestPrediction.prediction_id ?? latestPrediction.id ?? "latest"}`,
        category: "Predictions",
        title: `Performance prediction: ${latestPrediction.performance_status ?? "Updated"}`,
        detail: `Estimated academic score: ${Number(latestPrediction.predicted_score ?? 0).toFixed(1)}%`,
        time: latestPrediction.prediction_date ? new Date(latestPrediction.prediction_date).toLocaleDateString() : "Latest",
        icon: Target,
        color: "bg-emerald-50 text-emerald-600",
      });
    }
    weakAreas.forEach((wa, idx) => {
      list.push({
        id: `wa-${wa.weak_area_id ?? wa.id ?? idx}`,
        category: "Weak Areas",
        title: `Weak area flagged${wa.topic ? `: ${wa.topic}` : ""}`,
        detail: `Performance gap: ${Number(wa.performance_gap ?? 0).toFixed(1)}% below target`,
        time: "Active",
        icon: AlertTriangle,
        color: "bg-amber-50 text-amber-600",
      });
    });
    return list;
  }, [records, latestPrediction, weakAreas]);

  const [improvementPlanOpen, setImprovementPlanOpen] = useState(false);
  const [activityHistoryOpen, setActivityHistoryOpen] = useState(false);
  const recentActivities = liveActivities.slice(0, 3);

  return (
    <div className="space-y-6 pb-10">
      <section className="relative overflow-hidden rounded-2xl bg-slate-950 px-6 py-7 text-white shadow-xl shadow-slate-200/50 md:px-8 md:py-8">
        <div className="absolute right-[-40px] top-[-70px] size-60 rounded-full border-[28px] border-blue-500/10" />
        <div className="relative max-w-2xl">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-400/10 px-3 py-1.5 text-[11px] font-semibold text-blue-200">
            <Sparkles className="size-3.5" /> Student workspace
          </div>
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
            Good morning, {displayName} <span className="text-blue-400">✦</span>
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-400">
            {records.length === 0
              ? "Welcome! Start by updating your academic profile and adding your subject marks."
              : "Your academic profile and performance analytics are synced live with your records."}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button onClick={onProfile} className="h-10 rounded-xl bg-blue-500 px-4 text-sm font-semibold text-white hover:bg-blue-400">
              <UserRound className="size-4" /> Update profile
            </Button>
            <Button
              onClick={() => onLearning()}
              variant="outline"
              className="h-10 rounded-xl border-slate-700 bg-transparent px-4 text-sm font-semibold text-slate-200 hover:bg-slate-800 hover:text-white"
            >
              Open learning plan <ArrowUpRight className="size-4" />
            </Button>
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className={cardClass}>
          <div className="flex items-start justify-between">
            <span className="flex size-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
              <GraduationCap className="size-5" />
            </span>
            <ArrowUpRight className="size-4 text-slate-300" />
          </div>
          <p className="mt-5 text-2xl font-bold tracking-tight text-slate-950">{currentCgpa}</p>
          <p className="mt-1 text-sm font-semibold text-slate-600">Current CGPA</p>
          <p className="mt-2 text-xs font-medium text-slate-500">
            {profile?.semester ? `Semester ${profile.semester} profile` : "No profile saved yet"}
          </p>
        </div>

        <div className={cardClass}>
          <div className="flex items-start justify-between">
            <span className="flex size-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CalendarDays className="size-5" />
            </span>
            <ArrowUpRight className="size-4 text-slate-300" />
          </div>
          <p className="mt-5 text-2xl font-bold tracking-tight text-slate-950">{avgAttendance}</p>
          <p className="mt-1 text-sm font-semibold text-slate-600">Attendance</p>
          <p className="mt-2 text-xs font-medium text-slate-500">
            {records.length > 0 ? `Across ${records.length} recorded subjects` : "No attendance recorded yet"}
          </p>
        </div>

        <div className={cardClass}>
          <div className="flex items-start justify-between">
            <span className="flex size-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <BookOpen className="size-5" />
            </span>
            <ArrowUpRight className="size-4 text-slate-300" />
          </div>
          <p className="mt-5 text-2xl font-bold tracking-tight text-slate-950">{subjectCount}</p>
          <p className="mt-1 text-sm font-semibold text-slate-600">Recorded subjects</p>
          <p className="mt-2 text-xs font-medium text-slate-500">
            {weakAreas.length > 0 ? `${weakAreas.length} weak area(s) flagged` : "0 weak areas flagged"}
          </p>
        </div>

        <div className={cardClass}>
          <div className="flex items-start justify-between">
            <span className="flex size-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Sparkles className="size-5" />
            </span>
            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-700">
              Coming in Phase II
            </span>
          </div>
          <p className="mt-5 text-2xl font-bold tracking-tight text-slate-950">Phase II</p>
          <p className="mt-1 text-sm font-semibold text-slate-600">AI learning readiness</p>
          <p className="mt-2 text-xs font-medium text-slate-500">Growth tracker & skill gap suite</p>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_0.82fr]">
        <section className={cardClass}>
          <SectionTitle
            title="Recent activity"
            caption="Live updates from your academic records and analytics."
            action="View all activity"
            onAction={() => setActivityHistoryOpen(true)}
          />
          {recentActivities.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-slate-200 p-6 text-center">
              <p className="text-sm font-semibold text-slate-700">No academic records found yet</p>
              <p className="mt-1 text-xs text-slate-500">Add your semester profile and subject marks in My Profile to see live insights here.</p>
              <Button onClick={onProfile} variant="outline" className="mt-4 h-9 rounded-xl text-xs font-bold">
                Go to My Profile
              </Button>
            </div>
          ) : (
            <div className="mt-6 space-y-5">
              {recentActivities.map((activity) => {
                const Icon = activity.icon;
                return (
                  <button
                    type="button"
                    key={activity.id}
                    onClick={onProfile}
                    className="group flex w-full gap-3 rounded-xl text-left transition hover:bg-slate-50"
                  >
                    <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${activity.color}`}>
                      <Icon className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-bold text-slate-800">{activity.title}</span>
                        <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{activity.time}</span>
                      </span>
                      <span className="mt-1 block text-xs leading-5 text-slate-500">{activity.detail}</span>
                    </span>
                    <ArrowRight className="mt-2 size-4 shrink-0 text-blue-500 opacity-0 transition group-hover:opacity-100" />
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <section className={cardClass}>
          <SectionTitle title="Predicted performance" caption="Computed from your normalized subject marks and CGPA." />
          <div className="mt-6 flex items-center gap-5">
            <div className="relative flex size-28 shrink-0 items-center justify-center rounded-full border-[12px] border-blue-500">
              <div className="flex flex-col items-center">
                <span className="text-2xl font-bold text-slate-900">{readinessScore}</span>
                <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">/ 100</span>
              </div>
            </div>
            <div>
              <p className="text-sm font-bold text-slate-800">
                {records.length === 0
                  ? "Awaiting academic data"
                  : latestPrediction?.performance_status ?? (readinessScore >= 60 ? "On Track" : "Needs Attention")}
              </p>
              <p className="mt-2 text-xs leading-5 text-slate-500">
                {records.length === 0
                  ? "Add subject marks in My Profile and run prediction in Student Analytics to generate your forecast."
                  : `Based on ${records.length} recorded subject(s) and ${weakAreas.length} identified weak area(s).`}
              </p>
              <button type="button" onClick={() => setImprovementPlanOpen(true)} className="mt-3 text-xs font-bold text-blue-600 hover:text-blue-700">
                See improvement plan <ArrowUpRight className="ml-1 inline size-3.5" />
              </button>
            </div>
          </div>
        </section>
      </div>

      {activityHistoryOpen && (
        <ActivityHistory items={liveActivities} onClose={() => setActivityHistoryOpen(false)} onOpenProfile={onProfile} />
      )}
      {improvementPlanOpen && <ImprovementPlanModal onClose={() => setImprovementPlanOpen(false)} />}
    </div>
  );
}