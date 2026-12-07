import { NextRequest, NextResponse } from "next/server";
import {
  analyzeStudentPerformance,
  DEFAULT_TARGET_THRESHOLD,
  type RawAcademicRecord,
} from "@/lib/performance-engine";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      studentId?: string;
      records?: RawAcademicRecord[];
      targetThreshold?: number;
      persist?: boolean;
    };

    const records = Array.isArray(body.records) ? body.records : [];
    const targetThreshold =
      typeof body.targetThreshold === "number" && body.targetThreshold > 0
        ? body.targetThreshold
        : DEFAULT_TARGET_THRESHOLD;

    const result = analyzeStudentPerformance(records, targetThreshold);

    const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim().replace(/\/$/, "");
    const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "").trim();
    const authHeader = request.headers.get("authorization");

    if (body.persist && body.studentId && supabaseUrl && anonKey && authHeader) {
      const headers = {
        apikey: anonKey,
        Authorization: authHeader,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      };

      await fetch(`${supabaseUrl}/rest/v1/performance_predictions`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          student_id: body.studentId,
          predicted_sgpa: result.predictedSgpa,
          predicted_percentage: result.overallScore,
          risk_level: result.riskLevel,
          confidence_score: result.confidenceScore,
          model_version: "stage-1-v1",
          factors: {
            risk_status: result.riskStatus,
            average_attendance: result.averageAttendance,
            weak_area_count: result.weakAreas.length,
          },
        }),
      }).catch(() => undefined);

      if (result.weakAreas.length > 0) {
        await fetch(`${supabaseUrl}/rest/v1/weak_areas`, {
          method: "POST",
          headers,
          body: JSON.stringify(
            result.weakAreas.map((area) => ({
              student_id: body.studentId,
              subject_id: area.subject_id,
              topic: area.topic,
              severity: area.severity,
              current_score: area.current_score,
              target_score: area.target_score,
              recommendation: area.recommendation,
            })),
          ),
        }).catch(() => undefined);
      }
    }

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to compute performance prediction." },
      { status: 400 },
    );
  }
}
