"use client";

import { useEffect, useState } from "react";
import { BookOpen, Lightbulb, ListChecks, Sparkles, Target, X } from "lucide-react";

type MemoryRecord = { memory_type: string; concept: string; context: string; severity: string };

export function AITutorPanel({ open, onClose, memory, onAction }: { open: boolean; onClose: () => void; memory: MemoryRecord[]; onAction: (action: string) => void }) {
  const [response, setResponse] = useState("Choose a quick action and your personalized response will appear here.");
  const struggle = memory.find((item) => item.memory_type === "struggle");
  const strength = memory.find((item) => item.memory_type === "strength");
  useEffect(() => {
    if (!open) return undefined;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [open, onClose]);
  const chooseAction = (action: string) => {
    const responses: Record<string, string> = { "Explain Simply": "Think of Big O like a growth forecast: it tells you how the work changes when the input gets bigger. Start by counting the loop that can run the most times.", "Generate Practice Problem": "Practice problem: compare a single loop that scans n values with two nested loops that each scan n values. Which one grows faster, and why?", "Summarize Key Takeaways": "Key takeaways: measure growth, name the dominant operation, and choose the simplest structure that keeps performance within your goal." };
    if (responses[action]) setResponse(responses[action]);
    onAction(action);
  };
  if (!open) return <button type="button" aria-label="Open AI tutor" onClick={() => onAction("open")} className="fixed bottom-6 right-6 z-30 flex items-center gap-2 rounded-full bg-slate-950 px-4 py-3 text-sm font-bold text-white shadow-xl shadow-slate-950/20 transition hover:-translate-y-0.5 hover:bg-blue-600"><Sparkles className="size-4 text-blue-300" /> Ask AI tutor</button>;
  return <><button type="button" aria-label="Close AI tutor overlay" onClick={onClose} className="fixed inset-0 z-40 bg-black/30" /><aside role="dialog" aria-modal="true" aria-label="AI tutor quick actions" className="fixed bottom-20 right-6 z-[9999] flex max-h-[80vh] w-[420px] max-w-[calc(100vw-32px)] animate-in slide-in-from-bottom-3 fade-in duration-200 flex-col overflow-y-auto rounded-2xl bg-white p-6 text-slate-900 shadow-2xl"><div className="flex items-center justify-between gap-4 bg-slate-950 -mx-6 -mt-6 px-5 py-4 text-white"><div className="flex items-center gap-3"><span className="flex size-9 items-center justify-center rounded-xl bg-blue-500"><Sparkles className="size-4" /></span><div><p className="text-sm font-bold">IntelliLearn tutor</p><p className="text-[10px] uppercase tracking-[0.14em] text-slate-400">Memory-aware guidance</p></div></div><button type="button" aria-label="Close AI tutor" onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"><X className="size-4" /></button></div><div className="mt-5 rounded-2xl border border-blue-100 bg-blue-50 p-4"><div className="flex items-center gap-2 text-xs font-bold text-blue-700"><Lightbulb className="size-4" /> I remember where you are</div><p className="mt-2 text-sm leading-6 text-blue-950">You are strong in {strength?.concept ?? "your recent work"}, and I’ll slow down around {struggle?.concept ?? "new concepts"} today.</p></div><div className="mt-5 rounded-2xl border border-blue-200 bg-white p-4 text-sm leading-6 text-slate-900 shadow-sm"><p className="text-[10px] font-bold uppercase tracking-[0.15em] text-blue-600">Tutor response</p><p className="mt-2">{response}</p></div><p className="mt-5 text-xs font-bold text-slate-500">Quick actions</p><div className="mt-3 grid gap-2"><button type="button" onClick={() => chooseAction("Explain Simply")} className="flex items-center gap-3 rounded-xl border border-slate-200 px-3 py-3 text-left text-xs font-bold text-slate-700 hover:border-blue-300 hover:bg-blue-50"><BookOpen className="size-4 text-blue-600" /> Explain Simply</button><button type="button" onClick={() => chooseAction("Generate Practice Problem")} className="flex items-center gap-3 rounded-xl border border-slate-200 px-3 py-3 text-left text-xs font-bold text-slate-700 hover:border-blue-300 hover:bg-blue-50"><Target className="size-4 text-violet-600" /> Generate Practice Problem</button><button type="button" onClick={() => chooseAction("Summarize Key Takeaways")} className="flex items-center gap-3 rounded-xl border border-slate-200 px-3 py-3 text-left text-xs font-bold text-slate-700 hover:border-blue-300 hover:bg-blue-50"><ListChecks className="size-4 text-emerald-600" /> Summarize Key Takeaways</button></div></aside></>;
}
