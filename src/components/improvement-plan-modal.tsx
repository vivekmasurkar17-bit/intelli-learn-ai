"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Check, Target, X } from "lucide-react";

const recommendations = [
  { id: "graph-traversal", title: "Complete Graph Traversal assignment", detail: "Finish the BFS and DFS problem set to strengthen your algorithms readiness.", progress: 62, steps: ["Review the traversal lesson", "Solve the two practice problems", "Submit the assignment for feedback"] },
  { id: "ml-foundations", title: "Improve Machine Learning Foundations score", detail: "Complete the next checkpoint and revisit model evaluation concepts.", progress: 44, steps: ["Review model evaluation notes", "Complete the Friday quiz", "Apply the concept in a small notebook"] },
  { id: "sql-project", title: "Verify one SQL project skill", detail: "Add a measurable database project to make your placement profile stronger.", progress: 28, steps: ["Choose a project dataset", "Document the schema and queries", "Add the project to your profile"] },
];

export function ImprovementPlanModal({ onClose }: { onClose: () => void }) {
  const [targets, setTargets] = useState<string[]>([]);
  const addTarget = (id: string, title: string) => {
    setTargets((current) => current.includes(id) ? current : [...current, id]);
    toast.success(`${title} added to your Learning Plan`);
  };

  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-labelledby="improvement-plan-title"><div className="max-h-[88vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl md:p-8"><div className="flex items-start justify-between gap-4"><div><p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-blue-600"><Target className="size-4" /> AI growth plan</p><h2 id="improvement-plan-title" className="mt-2 text-2xl font-bold tracking-tight text-slate-950">Improvement Plan</h2><p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">Turn your readiness score into a focused set of actions. Complete these goals to move from 86 toward your next milestone.</p></div><button type="button" aria-label="Close improvement plan" onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X className="size-5" /></button></div><div className="mt-6 space-y-4">{recommendations.map((recommendation) => { const added = targets.includes(recommendation.id); return <article key={recommendation.id} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5"><div className="flex flex-col justify-between gap-4 md:flex-row md:items-start"><div className="min-w-0 flex-1"><h3 className="text-base font-bold text-slate-900">{recommendation.title}</h3><p className="mt-1 text-sm leading-5 text-slate-500">{recommendation.detail}</p></div><button type="button" disabled={added} onClick={() => addTarget(recommendation.id, recommendation.title)} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-500 px-3 py-2.5 text-xs font-bold text-white hover:bg-blue-600 disabled:bg-emerald-100 disabled:text-emerald-700">{added ? <Check className="size-4" /> : <Target className="size-4" />} {added ? "Added to Learning Plan" : "Add target to Learning Plan"}</button></div><div className="mt-5"><div className="mb-2 flex items-center justify-between text-xs"><span className="font-bold text-slate-600">Progress</span><span className="font-bold text-blue-600">{recommendation.progress}%</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-blue-500" style={{ width: `${recommendation.progress}%` }} /></div></div><ol className="mt-5 grid gap-2 md:grid-cols-3">{recommendation.steps.map((step, index) => <li key={step} className="flex gap-2 rounded-xl bg-white p-3 text-xs leading-5 text-slate-600"><span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-blue-50 text-[10px] font-bold text-blue-700">{index + 1}</span>{step}</li>)}</ol></article>; })}</div></div></div>;
}
