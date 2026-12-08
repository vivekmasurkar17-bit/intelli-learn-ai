"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, BarChart3, CheckCircle2, RefreshCw, Search, Sparkles, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSupabaseQuery } from "@/hooks/use-supabase-query";
import { supabaseConfig, hasSupabaseConfig, getStoredSession } from "@/lib/supabase";
import { getCurrentUser } from "@/lib/current-user";
import { analyzeStudentPerformance, DEFAULT_TARGET_THRESHOLD } from "@/lib/performance-engine";

export type StudentAnalyticsRecord = {
  id?: string | number;
  roll_number: string;
  student_name: string;
  subject_name: string;
  teacher_name: string;
  marks_obtained: number;
  attendance_pct: number;
  assignment_status: string;
  department: string;
  semester: string | number;
};

type DbAcademicRecord = {
  id: string;
  student_id: string;
  subject_id: string | null;
  semester: number;
  marks_obtained: number;
  max_marks: number;
  attendance_pct: number;
  assignment_status: string;
};

const card = "rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm";
const performanceStatus = (record: StudentAnalyticsRecord) => {
  const marks = Number(record.marks_obtained);
  const attendance = Number(record.attendance_pct);
  if (marks < 40 || attendance < 50) return "Needs Focus";
  if (marks >= 75 && attendance >= 75) return "Top Performer";
  return "Average";
};

export function StudentAnalyticsWorkspace({ teacherScoped = false }: { teacherScoped?: boolean }) {
  const session = getStoredSession();
  const currentUser = getCurrentUser();
  const metadata = session?.user.user_metadata ?? {};
  const assignedSubjects = [metadata.subject_name, metadata.subjectName, metadata.subject, metadata.subjects_taught, metadata.subjectsTaught, metadata.assigned_subjects]
    .flatMap((value) => (Array.isArray(value) ? value.map(String) : typeof value === "string" ? value.split(",") : []))
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
  const assignedDepartment = String(metadata.department ?? getCurrentUser()?.department ?? "").trim().toLowerCase();

  // Student (non-teacher-scoped) views must expose only the current student's own records.
  const currentStudentKey = (currentUser?.name || currentUser?.full_name || session?.user.email || String(metadata.full_name ?? "")).trim().toLowerCase();

  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("All departments");
  const [semester, setSemester] = useState("All semesters");
  const [predicting, setPredicting] = useState(false);

  const query = useSupabaseQuery<StudentAnalyticsRecord[]>("student_analytics?select=*&order=student_name.asc", [], {
    enabled: hasSupabaseConfig,
    intervalMs: 15000,
  });
  const academicRecordsQuery = useSupabaseQuery<DbAcademicRecord[]>(
    session?.user.id ? `academic_records?student_id=eq.${encodeURIComponent(session.user.id)}&select=*` : "",
    [],
    { enabled: Boolean(session?.user.id) && hasSupabaseConfig, intervalMs: 15000 },
  );

  const allRecords = query.data;
  const ownRecords = teacherScoped
    ? allRecords
    : allRecords.filter((record) => {
        if (!currentStudentKey) return false;
        return String(record.student_name ?? "").trim().toLowerCase() === currentStudentKey;
      });
  const scopedRecords = teacherScoped
    ? ownRecords.filter(
        (record) =>
          assignedSubjects.some((subject) => record.subject_name?.trim().toLowerCase() === subject) ||
          (Boolean(assignedDepartment) && record.department?.trim().toLowerCase() === assignedDepartment),
      )
    : ownRecords;
  const records = teacherScoped && allRecords.length && scopedRecords.length === 0 ? allRecords : scopedRecords;
  const departments = [...new Set(records.map((record) => record.department).filter(Boolean))].sort();
  const semesters = [...new Set(records.map((record) => String(record.semester)).filter(Boolean))].sort();

  const filtered = useMemo(
    () =>
      records.filter(
        (record) =>
          `${record.student_name} ${record.roll_number}`.toLowerCase().includes(search.toLowerCase()) &&
          (department === "All departments" || record.department === department) &&
          (semester === "All semesters" || String(record.semester) === semester),
      ),
    [records, search, department, semester],
  );

  const predictionInput = useMemo(() => {
    if (academicRecordsQuery.data.length > 0) {
      return academicRecordsQuery.data.map((r) => ({
        id: r.id,
        student_id: r.student_id,
        subject_id: r.subject_id,
        subject_name: `Semester ${r.semester}`,
        marks_obtained: Number(r.marks_obtained ?? 0),
        max_marks: Number(r.max_marks ?? 100) || 100,
        attendance_pct: Number(r.attendance_pct ?? 0),
        assignment_status: r.assignment_status,
      }));
    }
    return filtered.map((r) => ({
      subject_name: r.subject_name,
      marks_obtained: Number(r.marks_obtained ?? 0),
      max_marks: 100,
      attendance_pct: Number(r.attendance_pct ?? 0),
      assignment_status: r.assignment_status,
    }));
  }, [academicRecordsQuery.data, filtered]);

  const prediction = useMemo(() => analyzeStudentPerformance(predictionInput, DEFAULT_TARGET_THRESHOLD), [predictionInput]);

  const runPredictionSync = async () => {
    setPredicting(true);
    try {
      const response = await fetch("/api/predict-performance", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
        },
        body: JSON.stringify({
          studentId: session?.user.id,
          records: predictionInput,
          targetThreshold: DEFAULT_TARGET_THRESHOLD,
          persist: Boolean(session?.user.id && session?.access_token),
        }),
      });
      if (!response.ok) throw new Error("Prediction endpoint failed");
      toast.success("Performance prediction & weak areas updated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to run prediction");
    } finally {
      setPredicting(false);
    }
  };

  const averageAttendance = records.length ? Math.round(records.reduce((sum, record) => sum + Number(record.attendance_pct || 0), 0) / records.length) : 0;
  const averageMarks = records.length ? Math.round(records.reduce((sum, record) => sum + Number(record.marks_obtained || 0), 0) / records.length) : 0;
  const topPerformers = records.filter((record) => performanceStatus(record) === "Top Performer").length;
  const statusTone = (status: string) => (status === "Top Performer" ? "bg-emerald-50 text-emerald-700" : status === "Needs Focus" ? "bg-rose-50 text-rose-700" : "bg-blue-50 text-blue-700");
  const assignmentTone = (status: string) => (["submitted", "graded"].includes(status.toLowerCase()) ? "bg-emerald-50 text-emerald-700" : status.toLowerCase() === "late" ? "bg-orange-50 text-orange-700" : "bg-rose-50 text-rose-700");

  return (
    <div className="space-y-6 pb-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-blue-600">
            <BarChart3 className="size-4" /> Academic insights
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 md:text-3xl">Student Analytics & Prediction</h1>
          <p className="mt-2 text-sm text-slate-500">Normalized marks, performance prediction, and ranked weak-area detection.</p>
        </div>
        <Button type="button" onClick={runPredictionSync} disabled={predicting || predictionInput.length === 0} className="h-10 rounded-xl bg-slate-950 px-4 text-xs font-bold text-white hover:bg-slate-800">
          <RefreshCw className={`size-3.5 ${predicting ? "animate-spin" : ""}`} /> {predicting ? "Calculating..." : "Recalculate Prediction"}
        </Button>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Total Records", records.length, "bg-blue-50 text-blue-600"],
          ["Average Attendance", `${averageAttendance}%`, "bg-violet-50 text-violet-600"],
          ["Average Marks", `${averageMarks}%`, "bg-amber-50 text-amber-600"],
          ["Top Performers", topPerformers, "bg-emerald-50 text-emerald-600"],
        ].map(([label, value, tone]) => (
          <div key={String(label)} className={card}>
            <span className={`flex size-10 items-center justify-center rounded-xl ${tone}`}><UsersRound className="size-5" /></span>
            <p className="mt-5 text-2xl font-bold text-slate-950">{value}</p>
            <p className="mt-1 text-sm font-semibold text-slate-600">{label}</p>
          </div>
        ))}
      </div>

      <section className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <div className={card}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-blue-600">
                <Sparkles className="size-3.5" /> Performance Prediction
              </p>
              <h2 className="mt-2 text-lg font-bold text-slate-900">Academic Risk & SGPA Forecast</h2>
            </div>
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${prediction.riskStatus === "At Risk" ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}>
              {prediction.riskStatus === "At Risk" ? <AlertTriangle className="size-3.5" /> : <CheckCircle2 className="size-3.5" />}
              {prediction.riskStatus}
            </span>
          </div>
          {predictionInput.length === 0 ? (
            <p className="mt-4 rounded-xl border border-dashed border-slate-200 p-4 text-sm text-slate-500">No academic records found yet to compute a prediction.</p>
          ) : (
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Normalized Score</p>
                <p className="mt-1 text-2xl font-bold text-slate-950">{prediction.overallScore}%</p>
              </div>
              <div className="rounded-xl bg-blue-50 p-4">
                <p className="text-[10px] font-bold uppercase tracking-wide text-blue-600">Predicted SGPA</p>
                <p className="mt-1 text-2xl font-bold text-slate-950">{prediction.predictedSgpa}</p>
              </div>
              <div className="rounded-xl bg-violet-50 p-4">
                <p className="text-[10px] font-bold uppercase tracking-wide text-violet-600">Confidence</p>
                <p className="mt-1 text-2xl font-bold text-slate-950">{prediction.confidenceScore}%</p>
              </div>
            </div>
          )}
        </div>

        <div className={card}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-amber-600">Weak Area Detection</p>
              <h2 className="mt-2 text-lg font-bold text-slate-900">Ranked Performance Gaps (Target {DEFAULT_TARGET_THRESHOLD}%)</h2>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">{prediction.weakAreas.length} flagged</span>
          </div>
          {prediction.weakAreas.length === 0 ? (
            <p className="mt-4 rounded-xl border border-dashed border-slate-200 p-4 text-sm text-slate-500">
              {predictionInput.length === 0 ? "No student academic records found yet." : "All evaluated subjects meet or exceed the 60% target threshold."}
            </p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {prediction.weakAreas.slice(0, 5).map((area, index) => (
                <div key={`${area.topic}-${index}`} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-slate-900">#{index + 1} · {area.topic}</p>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${area.severity === "high" ? "bg-rose-100 text-rose-700" : area.severity === "medium" ? "bg-amber-100 text-amber-700" : "bg-blue-100 text-blue-700"}`}>
                      Gap: {area.gap.toFixed(1)}%
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">Current: {area.current_score}% · Target: {area.target_score}% — {area.recommendation}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className={card}>
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <h2 className="text-base font-bold text-slate-900">Student records</h2>
            <p className="mt-1 text-sm text-slate-500">{filtered.length} record{filtered.length === 1 ? "" : "s"} shown from `student_analytics`.</p>
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            <label className="relative">
              <span className="sr-only">Search students</span>
              <Search className="absolute left-3 top-3 size-4 text-slate-400" />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Name or roll number" className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none focus:border-blue-400 sm:w-56" />
            </label>
            <select aria-label="Filter by department" value={department} onChange={(event) => setDepartment(event.target.value)} className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700">
              <option>All departments</option>
              {departments.map((item) => <option key={item}>{item}</option>)}
            </select>
            <select aria-label="Filter by semester" value={semester} onChange={(event) => setSemester(event.target.value)} className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700">
              <option>All semesters</option>
              {semesters.map((item) => <option key={item}>{item}</option>)}
            </select>
          </div>
        </div>
        {query.error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">Unable to load student analytics: {query.error}</p>}
        {!hasSupabaseConfig && <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Supabase is not configured. Add the project URL and anon key to enable analytics.</p>}
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[1200px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400">
                <th className="pb-3">Roll number</th><th className="pb-3">Student name</th><th className="pb-3">Subject</th><th className="pb-3">Teacher</th><th className="pb-3">Marks</th><th className="pb-3">Attendance</th><th className="pb-3">Assignment</th><th className="pb-3">Department</th><th className="pb-3">Semester</th><th className="pb-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((record, index) => {
                const status = performanceStatus(record);
                return (
                  <tr key={record.id ?? `${record.roll_number}-${record.subject_name}-${index}`} className="border-b border-slate-50 last:border-0">
                    <td className="py-4 font-semibold text-slate-700">{record.roll_number}</td>
                    <td className="py-4 font-bold text-slate-900">{record.student_name}</td>
                    <td className="py-4 text-slate-600">{record.subject_name}</td>
                    <td className="py-4 text-slate-600">{record.teacher_name}</td>
                    <td className="py-4 font-bold text-slate-700">{record.marks_obtained}</td>
                    <td className="py-4 text-slate-700">{record.attendance_pct}%</td>
                    <td className="py-4"><span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${assignmentTone(record.assignment_status)}`}>{record.assignment_status}</span></td>
                    <td className="py-4 text-slate-600">{record.department}</td>
                    <td className="py-4 text-slate-600">{record.semester}</td>
                    <td className="py-4"><span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${statusTone(status)}`}>{status}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {query.loading && !records.length && <p className="p-8 text-center text-sm text-slate-500">Loading student analytics…</p>}
          {!query.loading && !filtered.length && <p className="p-8 text-center text-sm text-slate-500">No student academic records found yet.</p>}
        </div>
      </section>
      <p className="text-xs text-slate-400">Connected to {supabaseConfig.url ? new URL(supabaseConfig.url).host : "Supabase"} · public.student_analytics</p>
    </div>
  );
}
