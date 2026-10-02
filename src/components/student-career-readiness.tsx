"use client";

import { ReadinessScoreCard } from "@/components/student-overview";
import { ReadinessSuite as BaseReadinessSuite } from "@/components/readiness-suite";
import { StudentDashboardErrorBoundary } from "@/components/student-dashboard-error-boundary";

export function ReadinessSuite() {
  return <StudentDashboardErrorBoundary><div className="space-y-6"><ReadinessScoreCard /><BaseReadinessSuite /></div></StudentDashboardErrorBoundary>;
}
