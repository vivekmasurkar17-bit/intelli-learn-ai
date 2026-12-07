export type RawAcademicRecord = {
  id?: string;
  student_id?: string;
  subject_id?: string | null;
  subject_name?: string | null;
  subject_code?: string | null;
  semester?: number | string | null;
  marks_obtained: number;
  max_marks?: number | null;
  attendance_pct?: number | null;
  assignment_status?: string | null;
};

export type NormalizedRecord = {
  id?: string;
  subject_id: string | null;
  subject_name: string;
  marks_obtained: number;
  max_marks: number;
  percentage: number; // P_ij = (A_ij / A_max,j) * 100
  attendance_pct: number;
};

export type RankedWeakArea = {
  subject_id: string | null;
  topic: string;
  current_score: number; // P_ij
  target_score: number; // T_j (default 60)
  gap: number; // G_ij = max(0, T_j - P_ij)
  severity: "low" | "medium" | "high";
  recommendation: string;
};

export type PredictionResult = {
  overallScore: number;
  averageAttendance: number;
  predictedSgpa: number;
  riskStatus: "On Track" | "At Risk";
  riskLevel: "low" | "medium" | "high";
  confidenceScore: number;
  targetThreshold: number;
  normalizedRecords: NormalizedRecord[];
  weakAreas: RankedWeakArea[];
};

export const DEFAULT_TARGET_THRESHOLD = 60;

export function normalizeSubjectMark(marksObtained: number, maxMarks = 100): number {
  const safeMax = Number.isFinite(maxMarks) && maxMarks > 0 ? maxMarks : 100;
  const safeMarks = Number.isFinite(marksObtained) ? Math.max(0, marksObtained) : 0;
  const pct = (safeMarks / safeMax) * 100;
  return Math.round(Math.min(100, pct) * 100) / 100;
}

export function computePerformanceGap(percentage: number, target = DEFAULT_TARGET_THRESHOLD): number {
  return Math.round(Math.max(0, target - percentage) * 100) / 100;
}

export function analyzeStudentPerformance(
  records: RawAcademicRecord[],
  targetThreshold = DEFAULT_TARGET_THRESHOLD,
): PredictionResult {
  if (!records.length) {
    return {
      overallScore: 0,
      averageAttendance: 0,
      predictedSgpa: 0,
      riskStatus: "On Track",
      riskLevel: "low",
      confidenceScore: 0,
      targetThreshold,
      normalizedRecords: [],
      weakAreas: [],
    };
  }

  const normalizedRecords: NormalizedRecord[] = records.map((record) => {
    const maxMarks = Number(record.max_marks ?? 100) || 100;
    const marksObtained = Number(record.marks_obtained ?? 0);
    const percentage = normalizeSubjectMark(marksObtained, maxMarks);
    const attendancePct = Math.max(0, Math.min(100, Number(record.attendance_pct ?? 0)));
    return {
      id: record.id,
      subject_id: record.subject_id ?? null,
      subject_name: record.subject_name || record.subject_code || "Subject",
      marks_obtained: marksObtained,
      max_marks: maxMarks,
      percentage,
      attendance_pct: attendancePct,
    };
  });

  const overallScore =
    Math.round(
      (normalizedRecords.reduce((sum, item) => sum + item.percentage, 0) / normalizedRecords.length) * 100,
    ) / 100;

  const averageAttendance =
    Math.round(
      (normalizedRecords.reduce((sum, item) => sum + item.attendance_pct, 0) / normalizedRecords.length) * 100,
    ) / 100;

  // Weighted SGPA estimate combining normalized marks (80%) and attendance consistency (20%)
  const compositePct = overallScore * 0.8 + averageAttendance * 0.2;
  const predictedSgpa = Math.round(Math.min(10, Math.max(0, compositePct / 10)) * 100) / 100;

  const weakAreas: RankedWeakArea[] = normalizedRecords
    .filter((item) => item.percentage < targetThreshold)
    .map((item) => {
      const gap = computePerformanceGap(item.percentage, targetThreshold);
      const severity: RankedWeakArea["severity"] = gap >= 25 ? "high" : gap >= 12 ? "medium" : "low";
      return {
        subject_id: item.subject_id,
        topic: item.subject_name,
        current_score: item.percentage,
        target_score: targetThreshold,
        gap,
        severity,
        recommendation:
          gap >= 25
            ? `Priority focus needed in ${item.subject_name} (${gap.toFixed(1)}% below target). Schedule faculty review and practice foundational problems.`
            : `Review core concepts in ${item.subject_name} to close the ${gap.toFixed(1)}% gap to ${targetThreshold}%.`,
      };
    })
    .sort((a, b) => b.gap - a.gap);

  const isAtRisk = overallScore < targetThreshold || averageAttendance < 75 || weakAreas.some((w) => w.severity === "high");
  const riskLevel: PredictionResult["riskLevel"] =
    overallScore < 45 || averageAttendance < 60
      ? "high"
      : isAtRisk
        ? "medium"
        : "low";

  const confidenceScore = Math.min(95, 65 + normalizedRecords.length * 5);

  return {
    overallScore,
    averageAttendance,
    predictedSgpa,
    riskStatus: isAtRisk ? "At Risk" : "On Track",
    riskLevel,
    confidenceScore,
    targetThreshold,
    normalizedRecords,
    weakAreas,
  };
}
