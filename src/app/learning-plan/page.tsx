import { PhaseTwoGate } from "@/components/phase-two-gate";

export default function LearningPlanPage() {
  return (
    <main className="min-h-screen bg-slate-50 px-5 py-7 md:px-10 md:py-10">
      <PhaseTwoGate
        title="Personalized AI Learning Plan"
        description="Adaptive AI learning paths, AI Tutor guidance, AI Semester Progression Engine, and AI Student Journey Memory are scheduled for Phase II."
        modules={[
          "AI Semester Progression Engine",
          "Personalized AI Learning",
          "AI Tutor",
          "AI Student Journey Memory",
        ]}
        backHref="/"
      />
    </main>
  );
}
