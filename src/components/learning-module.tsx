"use client";

import { LearningModule as RestoredLearningModule } from "@/components/learning-module-original";

export function LearningModule(props: { initialLessonId?: string }) {
  return <RestoredLearningModule {...props} />;
}
