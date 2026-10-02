"use client";

import { useSyncExternalStore } from "react";
import { getStoredSession, hasSupabaseConfig, supabaseRequest } from "@/lib/supabase";

type Row = Record<string, unknown>;
export type StudentData = {
  studentId: string | null;
  profile: Row | null;
  analytics: Row[];
  subjectMarks: Row[];
  attendance: Row[];
  assignments: Row[];
  submissions: Row[];
  testMarks: Row[];
  materials: Row[];
  loading: boolean;
  error: string | null;
  cgpa: number | null;
  attendancePercentage: number | null;
  pendingAssignments: number;
  readiness: number | null;
  refresh: () => Promise<void>;
};

const emptyData: StudentData = { studentId: null, profile: null, analytics: [], subjectMarks: [], attendance: [], assignments: [], submissions: [], testMarks: [], materials: [], loading: false, error: null, cgpa: null, attendancePercentage: null, pendingAssignments: 0, readiness: null, refresh: async () => undefined };
let snapshot = emptyData;
let requestedStudentId: string | null = null;
let loadingPromise: Promise<void> | null = null;
const listeners = new Set<() => void>();

function notify() { listeners.forEach((listener) => listener()); }
function numberValue(row: Row, keys: string[]) { const value = keys.map((key) => row[key]).find((item) => item !== null && item !== undefined && item !== ""); return Number(value ?? 0); }
function calculateAttendance(rows: Row[]) { const attended = rows.reduce((sum, row) => sum + numberValue(row, ["attended", "classes_attended", "present", "attendance"]), 0); const total = rows.reduce((sum, row) => sum + numberValue(row, ["total_classes", "classes_held", "total"]), 0); if (total > 0) return Math.round(attended / total * 1000) / 10; const percentages = rows.map((row) => numberValue(row, ["attendance_percentage", "attendance_pct", "attendance"])).filter(Boolean); return percentages.length ? Math.round(percentages.reduce((sum, value) => sum + value, 0) / percentages.length * 10) / 10 : null; }
function calculateCgpa(rows: Row[]) { const marks = rows.map((row) => numberValue(row, ["marks", "marks_obtained", "score", "percentage"])).filter((mark) => mark > 0); return marks.length ? Math.round(marks.reduce((sum, mark) => sum + mark, 0) / marks.length / 10 * 100) / 100 : null; }
function calculateReadiness(cgpa: number | null, attendance: number | null, pendingAssignments: number, marks: Row[]) { if (cgpa === null && attendance === null && !marks.length) return null; const academic = cgpa === null ? 0 : Math.min(100, cgpa / 10 * 100); const attendanceScore = attendance ?? 0; const assignmentScore = Math.max(0, 100 - pendingAssignments * 5); return Math.round(academic * 0.45 + attendanceScore * 0.35 + assignmentScore * 0.2); }
async function read<T extends Row[]>(path: string): Promise<T> { const result = await supabaseRequest<T>(path, {}, getStoredSession()?.access_token); return (Array.isArray(result) ? result : []) as T; }

async function loadStudentData() {
  const session = getStoredSession();
  const studentId = session?.user.id ?? null;
  if (!studentId || !hasSupabaseConfig) { snapshot = { ...emptyData, studentId }; notify(); return; }
  if (loadingPromise && requestedStudentId === studentId) return loadingPromise;
  requestedStudentId = studentId;
  snapshot = { ...snapshot, studentId, loading: true, error: null, refresh: loadStudentData };
  notify();
  loadingPromise = (async () => {
    try {
      const profileRows = await read<Row[]>(`profiles?id=eq.${encodeURIComponent(studentId)}&select=*`).catch(() => []);
      const profile = profileRows[0] ?? null;
      const division = typeof profile?.division === "string" ? profile.division : typeof profile?.academic_division === "string" ? profile.academic_division : "";
      const assignmentPath = division ? `assignments?division=eq.${encodeURIComponent(division)}&select=*` : `assignments?student_id=eq.${encodeURIComponent(studentId)}&select=*`;
      const [analytics, subjectMarks, attendance, assignments, submissions, testMarks, materials] = await Promise.all([
        read<Row[]>(`student_analytics?student_id=eq.${encodeURIComponent(studentId)}&select=*`).catch(() => []),
        read<Row[]>(`student_subject_marks?student_id=eq.${encodeURIComponent(studentId)}&select=*`).catch(() => []),
        read<Row[]>(`attendance_assignments?student_id=eq.${encodeURIComponent(studentId)}&select=*`).catch(() => []),
        read<Row[]>(assignmentPath).catch(() => []),
        read<Row[]>(`assignment_submissions?student_id=eq.${encodeURIComponent(studentId)}&select=*`).catch(() => []),
        read<Row[]>(`test_marks?student_id=eq.${encodeURIComponent(studentId)}&select=*`).catch(() => []),
        read<Row[]>(`targeted_materials?student_id=eq.${encodeURIComponent(studentId)}&select=*&order=created_at.desc`).catch(() => []),
      ]);
      const cgpa = calculateCgpa(subjectMarks.length ? subjectMarks : [...analytics, ...testMarks]);
      const attendancePercentage = calculateAttendance(attendance.length ? attendance : analytics);
      const pendingAssignments = assignments.filter((assignment) => !submissions.some((submission) => String(submission.assignment_id ?? submission.id) === String(assignment.id) && ["submitted", "graded", "completed"].includes(String(submission.status ?? "").toLowerCase()))).length;
      snapshot = { ...snapshot, studentId, profile, analytics, subjectMarks, attendance, assignments, submissions, testMarks, materials, loading: false, error: null, cgpa, attendancePercentage, pendingAssignments, readiness: calculateReadiness(cgpa, attendancePercentage, pendingAssignments, subjectMarks.length ? subjectMarks : analytics), refresh: loadStudentData };
    } catch (error) {
      snapshot = { ...snapshot, loading: false, error: error instanceof Error ? error.message : "Unable to load student data.", refresh: loadStudentData };
    } finally { loadingPromise = null; notify(); }
  })();
  return loadingPromise;
}

export function useStudentData() {
  const data = useSyncExternalStore((listener) => { listeners.add(listener); void loadStudentData(); const onRealtime = () => void loadStudentData(); window.addEventListener("supabase-realtime-update", onRealtime); window.addEventListener("supabase-session-changed", onRealtime); return () => { listeners.delete(listener); window.removeEventListener("supabase-realtime-update", onRealtime); window.removeEventListener("supabase-session-changed", onRealtime); }; }, () => snapshot, () => snapshot);
  return data;
}
