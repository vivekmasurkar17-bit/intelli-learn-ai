"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { getStoredSession, hasSupabaseConfig, supabaseConfig, supabaseRequest } from "@/lib/supabase";
import { AITutorPanel } from "@/components/ai-tutor-panel";
import { useSupabaseQuery } from "@/hooks/use-supabase-query";
import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Check, CheckCircle2, ChevronDown, Clock3, Code2, FileText, Lightbulb, ListChecks, PlayCircle, Send, Sparkles, Target, X, Zap } from "lucide-react";

type Lesson = { id: string; title: string; duration: string; type: "Lesson" | "Quiz" | "Project"; completed: boolean; markdown: string; quizQuestion?: string; quizOptions?: string[]; correctAnswer?: string };
type MemoryRecord = { memory_type: string; concept: string; context: string; severity: string; score?: number };
type CourseProgressRecord = { lesson_id: string; completed_at: string };

type MarkdownBlock = { type: "heading" | "paragraph" | "code" | "list"; content: string };

const cardClass = "rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/30 md:p-6";

function SectionTitle({ title, caption, action }: { title: string; caption: string; action?: string }) {
  return <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-base font-bold text-slate-900">{title}</h2><p className="mt-1 text-sm text-slate-500">{caption}</p></div>{action && <button className="flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-700">{action}<ArrowUpRight className="size-3.5" /></button>}</div>;
}

const lessons: Lesson[] = [
  { id: "arrays", title: "Thinking in arrays", duration: "12 min", type: "Lesson", completed: true, markdown: "## The array mental model\nAn array stores values in a predictable sequence. When you understand the index, you understand the shape of the data.\n\n- Read values in constant time with an index.\n- Keep iteration explicit and easy to inspect.\n- Choose an array when order matters.\n\n```python\nscores = [82, 91, 76, 88]\ntop_score = max(scores)\nprint(top_score)\n```\n\nThe key idea is not memorizing syntax. It is choosing a structure that makes the next decision obvious." },
  { id: "complexity", title: "A practical guide to Big O", duration: "18 min", type: "Lesson", completed: false, markdown: "## Make performance visible\nBig O notation describes how work grows as input grows. Use it to compare approaches before you write a solution.\n\n```python\ndef find_first(values, target):\n    for index, value in enumerate(values):\n        if value == target:\n            return index\n    return -1\n```\n\nThis linear search is O(n), because in the worst case it checks every value. The goal is not to avoid O(n) entirely — it is to know when the trade-off is right." },
  { id: "hash-maps", title: "Hash maps and fast lookup", duration: "20 min", type: "Lesson", completed: false, markdown: "## Trade space for speed\nA hash map turns a key into a location, making repeated lookups fast and expressive.\n\n```python\nfrequency = {}\nfor item in values:\n    frequency[item] = frequency.get(item, 0) + 1\n```\n\nBefore the quiz, ask yourself: what belongs in the key, and what belongs in the value?", quizQuestion: "Which operation is a hash map designed to make efficient on average?", quizOptions: ["Looking up a value by its key", "Sorting every value", "Rendering a video"], correctAnswer: "Looking up a value by its key" },
  { id: "capstone", title: "Build a recommendation engine", duration: "45 min", type: "Project", completed: false, markdown: "## Apply the mental models\nBuild a small recommendation engine that ranks learning resources from a student’s recent activity.\n\nStart with a clear data model, explain your assumptions, and measure the result with one meaningful metric. Your first version only needs to be useful and understandable." },
];

const memorySeed: MemoryRecord[] = [
  { memory_type: "struggle", concept: "time complexity", context: "Needs a simpler explanation of how nested loops affect growth.", severity: "medium" },
  { memory_type: "strength", concept: "Python fundamentals", context: "Consistently solves syntax and data manipulation exercises.", severity: "low" },
  { memory_type: "quiz_performance", concept: "arrays", context: "Scored 92% on the last arrays checkpoint.", severity: "low", score: 92 },
];

function parseMarkdown(markdown: string): MarkdownBlock[] {
  const blocks: MarkdownBlock[] = [];
  let codeLines: string[] = [];
  let inCode = false;
  markdown.split("\n").forEach((line) => {
    if (line.startsWith("```")) {
      if (inCode) {
        blocks.push({ type: "code", content: codeLines.join("\n") });
        codeLines = [];
      }
      inCode = !inCode;
    } else if (inCode) {
      codeLines.push(line);
    } else if (line.startsWith("## ")) {
      blocks.push({ type: "heading", content: line.slice(3) });
    } else if (line.startsWith("- ")) {
      blocks.push({ type: "list", content: line.slice(2) });
    } else if (line.trim()) {
      blocks.push({ type: "paragraph", content: line });
    }
  });
  return blocks;
}

function MarkdownLesson({ markdown }: { markdown: string }) {
  return <div className="space-y-4 text-sm leading-7 text-slate-600">{parseMarkdown(markdown).map((block, index) => {
    if (block.type === "heading") return <h3 key={index} className="pt-2 text-xl font-bold tracking-tight text-slate-900">{block.content}</h3>;
    if (block.type === "code") return <pre key={index} className="overflow-x-auto rounded-2xl bg-slate-950 p-4 text-xs leading-6 text-blue-100"><code>{block.content}</code></pre>;
    if (block.type === "list") return <div key={index} className="flex items-start gap-3 rounded-xl bg-blue-50/70 px-4 py-3 text-sm text-blue-900"><Check className="mt-1 size-4 shrink-0 text-blue-600" />{block.content}</div>;
    return <p key={index}>{block.content}</p>;
  })}</div>;
}

function LegacyTutorPanel({ open, onClose, memory, onAction }: { open: boolean; onClose: () => void; memory: MemoryRecord[]; onAction: (action: string) => void }) {
  const struggle = memory.find((item) => item.memory_type === "struggle");
  const strength = memory.find((item) => item.memory_type === "strength");
  if (!open) return <button aria-label="Open AI tutor" onClick={() => onAction("open")} className="fixed bottom-6 right-6 z-20 flex items-center gap-2 rounded-full bg-slate-950 px-4 py-3 text-sm font-bold text-white shadow-xl shadow-slate-950/20 transition hover:-translate-y-0.5 hover:bg-blue-600"><Sparkles className="size-4 text-blue-300" /> Ask AI tutor</button>;
  return <><button aria-label="Close AI tutor overlay" onClick={onClose} className="fixed inset-0 z-30 bg-slate-950/20 lg:hidden" /><aside aria-label="AI tutor panel" className="fixed bottom-4 right-4 z-40 flex max-h-[calc(100vh-32px)] w-[min(390px,calc(100vw-32px))] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-slate-950/20"><div className="flex items-center justify-between bg-slate-950 px-5 py-4 text-white"><div className="flex items-center gap-3"><div className="flex size-9 items-center justify-center rounded-xl bg-blue-500"><Sparkles className="size-4" /></div><div><p className="text-sm font-bold">IntelliLearn tutor</p><p className="text-[10px] uppercase tracking-[0.14em] text-slate-400">Memory-aware guidance</p></div></div><button aria-label="Close AI tutor" onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"><X className="size-4" /></button></div><div className="flex-1 overflow-y-auto p-5"><div className="rounded-2xl border border-blue-100 bg-blue-50 p-4"><div className="flex items-center gap-2 text-xs font-bold text-blue-700"><Lightbulb className="size-4" /> I remember where you are</div><p className="mt-2 text-sm leading-6 text-blue-950">You are strong in {strength?.concept}, and I’ll slow down around {struggle?.concept} today.</p></div><div className="mt-5 rounded-2xl bg-slate-50 p-4"><p className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">Personalized suggestion</p><p className="mt-2 text-sm leading-6 text-slate-700">{struggle?.context} Try connecting the code example to one small input before moving on.</p></div><p className="mt-5 text-xs font-bold text-slate-500">Quick actions</p><div className="mt-3 grid gap-2"><button onClick={() => onAction("Explain Simply")} className="flex items-center gap-3 rounded-xl border border-slate-200 px-3 py-3 text-left text-xs font-bold text-slate-700 hover:border-blue-300 hover:bg-blue-50"><BookOpen className="size-4 text-blue-600" /> Explain Simply</button><button onClick={() => onAction("Generate Practice Problem")} className="flex items-center gap-3 rounded-xl border border-slate-200 px-3 py-3 text-left text-xs font-bold text-slate-700 hover:border-blue-300 hover:bg-blue-50"><Target className="size-4 text-violet-600" /> Generate Practice Problem</button><button onClick={() => onAction("Summarize Key Takeaways")} className="flex items-center gap-3 rounded-xl border border-slate-200 px-3 py-3 text-left text-xs font-bold text-slate-700 hover:border-blue-300 hover:bg-blue-50"><ListChecks className="size-4 text-emerald-600" /> Summarize Key Takeaways</button></div></div></aside></>;
}

function LayeredTutorPanel({ open, onClose, memory, onAction: parentAction }: { open: boolean; onClose: () => void; memory: MemoryRecord[]; onAction: (action: string) => void }) {
  const [response, setResponse] = useState("Choose a quick action and your personalized response will appear here.");
  const struggle = { concept: memory.find((item) => item.memory_type === "struggle")?.concept, context: response };
  const strength = memory.find((item) => item.memory_type === "strength");
  const onAction = (action: string) => {
    const responses: Record<string, string> = { "Explain Simply": "Think of Big O like a growth forecast: it tells you how the work changes when the input gets bigger. Start by counting the loop that can run the most times.", "Generate Practice Problem": "Practice problem: compare a single loop that scans n values with two nested loops that each scan n values. Which one grows faster, and why?", "Summarize Key Takeaways": "Key takeaways: measure growth, name the dominant operation, and choose the simplest structure that keeps performance within your goal." };
    if (responses[action]) setResponse(responses[action]);
    parentAction(action);
  };
  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);
  if (!open) return <button aria-label="Open AI tutor" onClick={() => onAction("open")} className="fixed bottom-6 right-6 z-30 flex items-center gap-2 rounded-full bg-slate-950 px-4 py-3 text-sm font-bold text-white shadow-xl shadow-slate-950/20 transition hover:-translate-y-0.5 hover:bg-blue-600"><Sparkles className="size-4 text-blue-300" /> Ask AI tutor</button>;
  return <><button aria-label="Close AI tutor overlay" onClick={onClose} className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm" /><aside role="dialog" aria-modal="true" aria-label="AI tutor quick actions" className="fixed bottom-20 right-6 z-[100] flex max-h-[calc(100vh-112px)] w-[min(390px,calc(100vw-32px))] animate-in slide-in-from-bottom-3 fade-in duration-200 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-slate-950/30"><div className="flex items-center justify-between bg-slate-950 px-5 py-4 text-white"><div className="flex items-center gap-3"><div className="flex size-9 items-center justify-center rounded-xl bg-blue-500"><Sparkles className="size-4" /></div><div><p className="text-sm font-bold">IntelliLearn tutor</p><p className="text-[10px] uppercase tracking-[0.14em] text-slate-400">Memory-aware guidance</p></div></div><button type="button" aria-label="Close AI tutor" onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"><X className="size-4" /></button></div><div className="flex-1 overflow-y-auto p-5"><div className="rounded-2xl border border-blue-100 bg-blue-50 p-4"><div className="flex items-center gap-2 text-xs font-bold text-blue-700"><Lightbulb className="size-4" /> I remember where you are</div><p className="mt-2 text-sm leading-6 text-blue-950">You are strong in {strength?.concept ?? "your recent work"}, and I’ll slow down around {struggle?.concept ?? "new concepts"} today.</p></div><div className="mt-5 rounded-2xl bg-slate-50 p-4"><p className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">Personalized suggestion</p><p className="mt-2 text-sm leading-6 text-slate-700">{struggle?.context ?? "Choose an action below for a focused explanation."}</p></div><p className="mt-5 text-xs font-bold text-slate-500">Quick actions</p><div className="mt-3 grid gap-2"><button type="button" onClick={() => onAction("Explain Simply")} className="flex items-center gap-3 rounded-xl border border-slate-200 px-3 py-3 text-left text-xs font-bold text-slate-700 hover:border-blue-300 hover:bg-blue-50"><BookOpen className="size-4 text-blue-600" /> Explain Simply</button><button type="button" onClick={() => onAction("Generate Practice Problem")} className="flex items-center gap-3 rounded-xl border border-slate-200 px-3 py-3 text-left text-xs font-bold text-slate-700 hover:border-blue-300 hover:bg-blue-50"><Target className="size-4 text-violet-600" /> Generate Practice Problem</button><button type="button" onClick={() => onAction("Summarize Key Takeaways")} className="flex items-center gap-3 rounded-xl border border-slate-200 px-3 py-3 text-left text-xs font-bold text-slate-700 hover:border-blue-300 hover:bg-blue-50"><ListChecks className="size-4 text-emerald-600" /> Summarize Key Takeaways</button></div></div></aside></>;
}

const TutorPanel = AITutorPanel;

export function LearningModule({ initialLessonId = "complexity" }: { initialLessonId?: string }) {
  const router = useRouter();
  const activeProfileId = getStoredSession()?.user.id ?? supabaseConfig.profileId;
  const [selectedLessonId, setSelectedLessonId] = useState(initialLessonId);
  const [completedLessons, setCompletedLessons] = useState<string[]>(["arrays"]);
  const [quizAnswer, setQuizAnswer] = useState<string | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [tutorOpen, setTutorOpen] = useState(false);
  const [tutorResponse, setTutorResponse] = useState("Choose a quick action and I’ll tailor the next explanation to your learning memory.");
  const [memory, setMemory] = useState<MemoryRecord[]>(memorySeed);
  const memoryPath = activeProfileId ? `ai_student_memory?student_id=eq.${encodeURIComponent(activeProfileId)}&order=created_at.desc` : "";
  const memoryQuery = useSupabaseQuery<MemoryRecord[]>(memoryPath, memorySeed, { enabled: Boolean(activeProfileId), intervalMs: 12000 });
  const progressPath = activeProfileId ? `course_progress?student_id=eq.${encodeURIComponent(activeProfileId)}&course_slug=eq.ai-foundations&select=lesson_id,completed_at&order=completed_at.asc` : "";
  const progressQuery = useSupabaseQuery<CourseProgressRecord[]>(progressPath, [{ lesson_id: "arrays", completed_at: "" }], { enabled: Boolean(activeProfileId), intervalMs: 12000 });
  const selectedLesson = useMemo(() => lessons.find((lesson) => lesson.id === selectedLessonId) ?? lessons[0], [selectedLessonId]);
  const progress = Math.round((completedLessons.length / lessons.length) * 100);

  useEffect(() => {
    const stored = window.localStorage.getItem("intellilearn-ai-memory");
    if (stored) {
      try { setMemory(JSON.parse(stored) as MemoryRecord[]); } catch { window.localStorage.removeItem("intellilearn-ai-memory"); }
    }
    if (hasSupabaseConfig && activeProfileId) {
      supabaseRequest<MemoryRecord[]>(`ai_student_memory?student_id=eq.${encodeURIComponent(activeProfileId)}&order=created_at.desc`, {}, undefined).then((remoteMemory) => { if (remoteMemory.length) setMemory(remoteMemory); }).catch(() => undefined);
    }
  }, []);

  useEffect(() => {
    if (memoryQuery.data.length && activeProfileId) setMemory(memoryQuery.data);
  }, [memoryQuery.data]);

  useEffect(() => {
    const storedProgress = window.localStorage.getItem("intellilearn-course-progress");
    if (storedProgress) {
      try { setCompletedLessons(JSON.parse(storedProgress) as string[]); } catch { window.localStorage.removeItem("intellilearn-course-progress"); }
    }
  }, []);

  useEffect(() => {
    if (activeProfileId && progressQuery.data.length) setCompletedLessons([...new Set(progressQuery.data.map((item) => item.lesson_id))]);
  }, [progressQuery.data]);

  const recordMemory = (entry: MemoryRecord) => {
    const nextMemory = [entry, ...memory].slice(0, 8);
    setMemory(nextMemory);
    window.localStorage.setItem("intellilearn-ai-memory", JSON.stringify(nextMemory));
    if (hasSupabaseConfig && activeProfileId) {
      supabaseRequest("ai_student_memory", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ student_id: activeProfileId, ...entry }) }).catch(() => undefined);
    }
  };

  const selectLesson = (lesson: Lesson) => {
    setSelectedLessonId(lesson.id);
    setQuizAnswer(null);
    setQuizSubmitted(false);
    setTutorOpen(false);
  };
  const completeLesson = () => {
    if (!completedLessons.includes(selectedLesson.id)) {
      const nextProgress = [...completedLessons, selectedLesson.id];
      setCompletedLessons(nextProgress);
      window.localStorage.setItem("intellilearn-course-progress", JSON.stringify(nextProgress));
      if (hasSupabaseConfig && activeProfileId) {
        supabaseRequest("course_progress", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ student_id: activeProfileId, course_slug: "ai-foundations", lesson_id: selectedLesson.id }) }).catch(() => undefined);
      }
    }
    setTutorResponse("Nice work. I’ve marked this lesson complete and will use that progress to shape your next recommendation.");
  };
  const handleTutorAction = (action: string) => {
    if (action === "open") { setTutorOpen(true); return; }
    const responses: Record<string, string> = { "Explain Simply": "Think of Big O like a growth forecast: it tells you how the work changes when the input gets bigger. Start by counting the loop that can run the most times.", "Generate Practice Problem": "Practice: compare a single loop that scans n values with two nested loops that each scan n values. Which one grows faster, and why?", "Summarize Key Takeaways": "Key takeaways: measure growth, name the dominant operation, and choose the simplest structure that keeps performance within your goal." };
    setTutorResponse(responses[action] ?? tutorResponse);
    setTutorOpen(true);
    recordMemory({ memory_type: "tutor_action", concept: selectedLesson.title, context: action, severity: "low" });
  };
  const submitQuiz = () => {
    setQuizSubmitted(true);
    recordMemory({ memory_type: "quiz_performance", concept: selectedLesson.title, context: quizAnswer === selectedLesson.correctAnswer ? "Answered correctly" : "Needs another explanation", severity: quizAnswer === selectedLesson.correctAnswer ? "low" : "medium", score: quizAnswer === selectedLesson.correctAnswer ? 100 : 0 });
  };

  return <div className="relative space-y-6 pb-16"><div className="flex flex-col justify-between gap-4 md:flex-row md:items-end"><div><button type="button" aria-label="Back to learning plan" onClick={() => router.push("/learning-plan")} className="mb-4 flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-500 hover:text-blue-600 hover:underline"><ArrowLeft className="size-3.5" /> Learning plan</button><p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-blue-600"><Zap className="size-4" /> Core learning module</p><h1 className="text-2xl font-bold tracking-tight text-slate-950 md:text-3xl">Python to intelligent systems</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Build the mental models behind modern AI — one practical lesson at a time.</p></div><div className="flex items-center gap-3"><div className="text-right"><p className="text-xs font-bold text-slate-700">{progress}% complete</p><p className="mt-1 text-[10px] text-slate-400">{completedLessons.length} of {lessons.length} lessons</p></div><div className="h-2 w-28 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-blue-500 transition-all" style={{ width: `${progress}%` }} /></div></div></div><section className="rounded-2xl bg-slate-950 p-6 text-white shadow-xl shadow-slate-200/50 md:p-8"><div className="flex flex-col justify-between gap-6 md:flex-row md:items-center"><div><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-blue-300"><BookOpen className="size-4" /> Course overview</div><h2 className="mt-4 text-2xl font-bold tracking-tight">AI Foundations: From Python to Models</h2><p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">Learn algorithms, data structures, and the reasoning patterns that make AI systems reliable.</p><div className="mt-5 flex flex-wrap gap-4 text-xs font-semibold text-slate-400"><span className="flex items-center gap-1.5"><Clock3 className="size-3.5" /> 4 modules · 3h 20m</span><span className="flex items-center gap-1.5"><ListChecks className="size-3.5" /> 12 checkpoints</span></div></div><div className="flex size-28 shrink-0 flex-col items-center justify-center rounded-full border-[10px] border-blue-500"><span className="text-2xl font-bold">{progress}%</span><span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">progress</span></div></div></section><div className="grid gap-6 xl:grid-cols-[0.78fr_1.22fr]"><section className={"rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/30 md:p-6"}><div className="flex items-center justify-between"><div><h2 className="text-base font-bold text-slate-900">Course modules</h2><p className="mt-1 text-sm text-slate-500">Choose your next lesson.</p></div><button className="rounded-lg p-2 text-slate-400 hover:bg-slate-50"><ChevronDown className="size-4" /></button></div><div className="mt-5 space-y-3">{[{ title: "01 · Core data structures", subtitle: "3 lessons · 50 min", color: "bg-blue-500", active: true }, { title: "02 · Algorithms in practice", subtitle: "3 lessons · 1h 05m", color: "bg-violet-500", active: false }, { title: "03 · Working with models", subtitle: "3 lessons · 45 min", color: "bg-amber-500", active: false }, { title: "04 · Capstone project", subtitle: "3 lessons · 1h 40m", color: "bg-emerald-500", active: false }].map((module, index) => <div key={module.title} className={`rounded-xl border p-3 ${module.active ? "border-blue-200 bg-blue-50/60" : "border-slate-100"}`}><div className="flex items-center gap-3"><span className={`flex size-9 items-center justify-center rounded-lg text-xs font-bold text-white ${module.color}`}>{String(index + 1).padStart(2, "0")}</span><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-slate-800">{module.title}</p><p className="mt-1 text-xs text-slate-500">{module.subtitle}</p></div>{module.active && <CheckCircle2 className="size-4 text-blue-500" />}</div></div>)}</div></section><section className={"rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/30 md:p-6"}><SectionTitle title="Lesson path" caption="Continue where your curiosity left off." /><div className="mt-5 space-y-2">{lessons.map((lesson) => <button key={lesson.id} onClick={() => selectLesson(lesson)} className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${selectedLesson.id === lesson.id ? "border-blue-300 bg-blue-50/60" : "border-slate-100 hover:border-slate-200 hover:bg-slate-50"}`}><span className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${lesson.completed || completedLessons.includes(lesson.id) ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-500"}`}>{lesson.completed || completedLessons.includes(lesson.id) ? <Check className="size-4" /> : lesson.type === "Project" ? <Target className="size-4" /> : <PlayCircle className="size-4" />}</span><span className="min-w-0 flex-1"><span className="block text-sm font-bold text-slate-800">{lesson.title}</span><span className="mt-1 block text-xs text-slate-500">{lesson.type} · {lesson.duration}</span></span>{selectedLesson.id === lesson.id && <ArrowRight className="size-4 text-blue-500" />}</button>)}</div></section></div><section className={cardClass}><div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 md:flex-row md:items-center"><div><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-blue-600"><FileText className="size-4" /> Markdown lesson</div><h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-950">{selectedLesson.title}</h2><p className="mt-1 text-sm text-slate-500">{selectedLesson.duration} · Read, practice, then reflect.</p></div><div className="flex gap-2"><Button variant="outline" onClick={() => setTutorOpen(true)} className="h-10 rounded-xl border-slate-200 text-xs font-bold text-slate-700 hover:bg-blue-50"><Sparkles className="size-4 text-blue-500" /> Ask AI tutor</Button><Button onClick={completeLesson} className="h-10 rounded-xl bg-blue-500 text-xs font-bold text-white hover:bg-blue-600">{completedLessons.includes(selectedLesson.id) ? "Completed" : "Mark complete"}<Check className="size-4" /></Button></div></div><div className="mt-6 grid gap-6 lg:grid-cols-[1fr_280px]"><article><MarkdownLesson markdown={selectedLesson.markdown} />{selectedLesson.type !== "Quiz" && <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50"><div className="flex aspect-[16/6] items-center justify-center bg-slate-900 text-white"><div className="text-center"><div className="mx-auto flex size-12 items-center justify-center rounded-full bg-blue-500"><PlayCircle className="size-6" /></div><p className="mt-3 text-sm font-bold">Video walkthrough placeholder</p><p className="mt-1 text-xs text-slate-400">A 06:42 visual explanation will live here.</p></div></div></div>}{selectedLesson.quizQuestion && <div className="mt-6 rounded-2xl border border-violet-200 bg-violet-50/60 p-5"><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-violet-700"><ListChecks className="size-4" /> Knowledge check</div><h3 className="mt-3 text-base font-bold text-slate-900">{selectedLesson.quizQuestion}</h3><div className="mt-4 space-y-2">{selectedLesson.quizOptions?.map((option) => <button key={option} onClick={() => { setQuizAnswer(option); setQuizSubmitted(false); }} className={`flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left text-sm font-semibold transition ${quizAnswer === option ? "border-violet-400 bg-white text-violet-800" : "border-violet-100 bg-white/60 text-slate-700 hover:border-violet-300"}`}><span className={`flex size-5 items-center justify-center rounded-full border text-[10px] ${quizAnswer === option ? "border-violet-500 bg-violet-500 text-white" : "border-slate-300"}`}>{quizAnswer === option && <Check className="size-3" />}</span>{option}</button>)}</div><Button onClick={submitQuiz} disabled={!quizAnswer} className="mt-4 h-10 rounded-xl bg-violet-600 px-4 text-xs font-bold text-white hover:bg-violet-700 disabled:opacity-50"><Send className="size-3.5" /> Check answer</Button>{quizSubmitted && <p className={`mt-3 text-sm font-bold ${quizAnswer === selectedLesson.correctAnswer ? "text-emerald-700" : "text-amber-700"}`}>{quizAnswer === selectedLesson.correctAnswer ? "Correct — this concept is sticking." : "Not quite yet. Ask the tutor for a simpler example."}</p>}</div>}</article><aside className="h-fit rounded-2xl bg-slate-50 p-4"><div className="flex items-center gap-2 text-xs font-bold text-slate-700"><Code2 className="size-4 text-blue-600" /> Lesson toolkit</div><div className="mt-4 space-y-3 text-xs leading-5 text-slate-500"><div className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-500" /> Try the code snippet in your own editor.</div><div className="flex gap-2"><Lightbulb className="mt-0.5 size-4 shrink-0 text-amber-500" /> Connect the idea to one real project.</div><div className="flex gap-2"><Target className="mt-0.5 size-4 shrink-0 text-violet-500" /> Use the quiz to update your learning memory.</div></div><button onClick={() => handleTutorAction("Summarize Key Takeaways")} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-700 hover:bg-blue-50"><Sparkles className="size-3.5 text-blue-500" /> Quick summary</button></aside></div></section><TutorPanel open={tutorOpen} onClose={() => setTutorOpen(false)} memory={memory} onAction={(action) => { handleTutorAction(action); if (action === "open") setTutorOpen(true); }} />{tutorOpen && <div className="fixed bottom-5 left-5 z-20 hidden max-w-xs rounded-2xl border border-blue-100 bg-white p-3 text-xs leading-5 text-slate-600 shadow-lg lg:block"><div className="flex items-start gap-2"><Sparkles className="mt-0.5 size-4 shrink-0 text-blue-500" /><span>{tutorResponse}</span></div></div>}</div>;
}
