"use client";

import { ReadinessScoreCard } from "@/components/student-overview";
import { ReadinessSuite as BaseReadinessSuite } from "@/components/readiness-suite";

export function ReadinessSuite() {
  return <div className="space-y-6"><ReadinessScoreCard /><BaseReadinessSuite /></div>;
}
