"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { getStoredSession, hasSupabaseConfig, supabaseConfig, supabaseRequest } from "@/lib/supabase";
import { useSupabaseQuery } from "@/hooks/use-supabase-query";
import { ArrowRight, BarChart3, Check, CheckCircle2, ChevronDown, Clock3, Code2, FileText, Lightbulb, Mic, PlayCircle, Send, Sparkles, Target, TrendingUp, Trophy, UserCheck, UsersRound, Volume2, X, Zap } from "lucide-react";

type TargetRole = "Full Stack Developer" | "Data Scientist";
type Skill = { name: string; current: number; target: number };
export type InterviewScorecard = { overall: number; clarity: number; technical: number; improvementAreas: string[]; completedAt: string };
type DbScorecard = { overall_score: number; clarity_score: number; technical_accuracy: number; improvement_areas: string[]; completed_at: string };

function getActiveProfileId() {
  return getStoredSession()?.user.id ?? supabaseConfig.profileId;
}

type SpeechRecognitionLike = { interimResults: boolean; continuous: boolean; onresult: ((event: SpeechRecognitionResultEventLike) => void) | null; onerror: (() => void) | null; start: () => void; stop: () => void };
type SpeechRecognitionResultEventLike = { results: { length: number; [index: number]: { length: number; [index: number]: { transcript: string } } } };
type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

type Feedback = { clarity: number; technical: number; note: string; areas: string[] };

const cardClass = "rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/30 md:p-6";
const roleSkills: Record<TargetRole, Skill[]> = {
  "Full Stack Developer": [
    { name: "React", current: 82, target: 90 },
    { name: "TypeScript", current: 72, target: 88 },
    { name: "APIs", current: 64, target: 85 },
    { name: "Testing", current: 48, target: 78 },
    { name: "System design", current: 42, target: 72 },
    { name: "SQL", current: 76, target: 82 },
  ],
  "Data Scientist": [
    { name: "Python", current: 88, target: 90 },
    { name: "Statistics", current: 54, target: 84 },
    { name: "SQL", current: 76, target: 82 },
    { name: "ML models", current: 62, target: 86 },
    { name: "Experimentation", current: 46, target: 78 },
    { name: "Storytelling", current: 58, target: 80 },
  ],
};

const learningPaths: Record<TargetRole, { title: string; detail: string; duration: string; skills: string[] }[]> = {
  "Full Stack Developer": [
    { title: "Ship production-ready APIs", detail: "Build and test a typed REST API with authentication and validation.", duration: "3 weeks", skills: ["APIs", "Testing"] },
    { title: "System design essentials", detail: "Practice the architecture decisions behind reliable web products.", duration: "2 weeks", skills: ["System design", "SQL"] },
  ],
  "Data Scientist": [
    { title: "Statistics for real decisions", detail: "Turn distributions, experiments, and uncertainty into clear conclusions.", duration: "2 weeks", skills: ["Statistics", "Experimentation"] },
    { title: "Modeling to storytelling", detail: "Train a model, evaluate it honestly, and explain the result to a team.", duration: "4 weeks", skills: ["ML models", "Storytelling"] },
  ],
};

const interviewQuestions = [
  "Tell me about a project where you had to make a difficult technical trade-off.",
  "How would you explain a complex technical idea to a non-technical stakeholder?",
  "What would you improve if you had one more week to work on your strongest project?",
];

function SectionTitle({ title, caption }: { title: string; caption: string }) {
  return <div><h2 className="text-base font-bold text-slate-900">{title}</h2><p className="mt-1 text-sm text-slate-500">{caption}</p></div>;
}

function SkillRadar({ skills }: { skills: Skill[] }) {
  const points = (values: number[]) => values.map((value, index) => {
    const angle = (Math.PI * 2 * index) / values.length - Math.PI / 2;
    const radius = 86 * (value / 100);
    return `${120 + Math.cos(angle) * radius},${120 + Math.sin(angle) * radius}`;
  }).join(" ");
  return <div className="relative mx-auto size-[270px] max-w-full"><svg viewBox="0 0 240 240" className="size-full" role="img" aria-label="Skill radar chart"><polygon points={points([100, 100, 100, 100, 100, 100])} fill="none" stroke="#e2e8f0" strokeWidth="1" /><polygon points={points([66, 66, 66, 66, 66, 66])} fill="none" stroke="#e2e8f0" strokeWidth="1" /><polygon points={points([33, 33, 33, 33, 33, 33])} fill="none" stroke="#e2e8f0" strokeWidth="1" />{skills.map((_, index) => { const angle = (Math.PI * 2 * index) / skills.length - Math.PI / 2; return <line key={index} x1="120" y1="120" x2={120 + Math.cos(angle) * 86} y2={120 + Math.sin(angle) * 86} stroke="#e2e8f0" strokeWidth="1" />; })}<polygon points={points(skills.map((skill) => skill.target))} fill="#dbeafe" fillOpacity="0.6" stroke="#60a5fa" strokeWidth="2" /><polygon points={points(skills.map((skill) => skill.current))} fill="#2563eb" fillOpacity="0.22" stroke="#2563eb" strokeWidth="2.5" />{skills.map((skill, index) => { const angle = (Math.PI * 2 * index) / skills.length - Math.PI / 2; return <circle key={skill.name} cx={120 + Math.cos(angle) * 86 * (skill.current / 100)} cy={120 + Math.sin(angle) * 86 * (skill.current / 100)} r="3.5" fill="#2563eb" />; })}</svg>{skills.map((skill, index) => { const angle = (Math.PI * 2 * index) / skills.length - Math.PI / 2; return <span key={skill.name} className="absolute max-w-[80px] text-center text-[10px] font-bold text-slate-500" style={{ left: `${50 + Math.cos(angle) * 49}%`, top: `${50 + Math.sin(angle) * 49}%`, transform: "translate(-50%, -50%)" }}>{skill.name}</span>; })}</div>;
}

function analyzeResponse(response: string): Feedback {
  const words = response.trim().split(/\s+/).filter(Boolean);
  const hasStructure = /because|first|then|finally|result|impact|trade-off/i.test(response);
  const hasTechnicalDetail = /api|database|test|user|performance|component|model|data|design|deploy/i.test(response);
  const clarity = Math.min(96, Math.max(42, 48 + words.length * 1.1 + (hasStructure ? 12 : 0)));
  const technical = Math.min(96, Math.max(38, 45 + (hasTechnicalDetail ? 30 : 8) + Math.min(words.length, 25) * 0.6));
  const areas = [!hasStructure ? "Use a clear beginning, decision, and outcome." : "Keep your strongest result at the top.", !hasTechnicalDetail ? "Name the technical decision or tool you used." : "Connect the technical choice to user impact."];
  return { clarity: Math.round(clarity), technical: Math.round(technical), note: words.length > 25 ? "Strong detail. Tighten the opening so the interviewer can follow your thinking quickly." : "Good starting point. Add one concrete result to make this answer more memorable.", areas };
}

function SpeechButton({ onTranscript }: { onTranscript: (value: string) => void }) {
  const [listening, setListening] = useState(false);
  const [notice, setNotice] = useState("");
  const startListening = () => {
    const speechWindow = window as typeof window & { SpeechRecognition?: SpeechRecognitionConstructor; webkitSpeechRecognition?: SpeechRecognitionConstructor };
    const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!Recognition) { setNotice("Speech input is not available here — you can type your answer instead."); return; }
    const recognition = new Recognition();
    recognition.interimResults = false;
    recognition.continuous = false;
    recognition.onresult = (event) => {
      const transcript = Array.from({ length: event.results.length }, (_, index) => event.results[index][0].transcript).join(" ");
      onTranscript(transcript);
      setListening(false);
    };
    recognition.onerror = () => { setListening(false); setNotice("I couldn’t hear that clearly. Try again or type your answer."); };
    setNotice("Listening… speak naturally about your experience.");
    setListening(true);
    recognition.start();
  };
  return <div><button type="button" onClick={startListening} className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition ${listening ? "border-blue-400 bg-blue-50 text-blue-700" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}><Mic className="size-4" /> {listening ? "Listening" : "Use voice"}</button>{notice && <p className="mt-2 text-[11px] text-slate-500">{notice}</p>}</div>;
}

export function ScorecardSnapshot({ audience }: { audience: "Placement Officers" | "Recruiters" }) {
  const [scorecard, setScorecard] = useState<InterviewScorecard | null>(null);
  const scorecardPath = getActiveProfileId() ? `interview_scorecards?student_id=eq.${encodeURIComponent(getActiveProfileId())}&select=overall_score,clarity_score,technical_accuracy,improvement_areas,completed_at&order=completed_at.desc&limit=1` : "";
  const scorecardQuery = useSupabaseQuery<DbScorecard[]>(scorecardPath, [], { enabled: Boolean(getActiveProfileId()), intervalMs: 12000 });
  useEffect(() => {
    const stored = window.localStorage.getItem("intellilearn-interview-scorecard");
    if (stored) {
      try { setScorecard(JSON.parse(stored) as InterviewScorecard); } catch { window.localStorage.removeItem("intellilearn-interview-scorecard"); }
    }
  }, []);
  useEffect(() => {
    const remote = scorecardQuery.data[0];
    if (remote) setScorecard({ overall: remote.overall_score, clarity: remote.clarity_score, technical: remote.technical_accuracy, improvementAreas: remote.improvement_areas, completedAt: remote.completed_at });
  }, [scorecardQuery.data]);
  return <section className={cardClass}><div className="flex items-start justify-between gap-3"><div><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-blue-600"><Trophy className="size-4" /> AI mock interview</div><h2 className="mt-3 text-base font-bold text-slate-900">Latest scorecard</h2><p className="mt-1 text-sm text-slate-500">Visible to {audience.toLowerCase()} reviewing this student.</p></div><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">Shared</span></div>{scorecard ? <div className="mt-5 grid gap-3 sm:grid-cols-3"><div className="rounded-xl bg-blue-50 p-4"><p className="text-[10px] font-bold uppercase tracking-wide text-blue-600">Overall</p><p className="mt-2 text-2xl font-bold text-slate-900">{scorecard.overall}/100</p></div><div className="rounded-xl bg-slate-50 p-4"><p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Clarity</p><p className="mt-2 text-xl font-bold text-slate-900">{scorecard.clarity}%</p></div><div className="rounded-xl bg-slate-50 p-4"><p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Technical</p><p className="mt-2 text-xl font-bold text-slate-900">{scorecard.technical}%</p></div></div> : <div className="mt-5 rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-500">No completed mock interview yet. The next scorecard will appear here automatically.</div>}</section>;
}

export function ReadinessSuite() {
  const [targetRole, setTargetRole] = useState<TargetRole>("Full Stack Developer");
  const [startedPath, setStartedPath] = useState("");
  const [interviewStarted, setInterviewStarted] = useState(false);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [response, setResponse] = useState("");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [scorecard, setScorecard] = useState<InterviewScorecard | null>(null);
  const skills = roleSkills[targetRole];
  const gaps = useMemo(() => [...skills].sort((a, b) => (b.target - b.current) - (a.target - a.current)), [skills]);
  const paths = learningPaths[targetRole];

  const saveScorecard = (nextFeedback: Feedback) => {
    const result: InterviewScorecard = { overall: Math.round((nextFeedback.clarity + nextFeedback.technical) / 2), clarity: nextFeedback.clarity, technical: nextFeedback.technical, improvementAreas: nextFeedback.areas, completedAt: new Date().toISOString() };
    setScorecard(result);
    window.localStorage.setItem("intellilearn-interview-scorecard", JSON.stringify(result));
    if (hasSupabaseConfig && getActiveProfileId()) {
      supabaseRequest("interview_scorecards", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ student_id: getActiveProfileId(), interview_type: "AI mock interview", overall_score: result.overall, clarity_score: result.clarity, technical_accuracy: result.technical, improvement_areas: result.improvementAreas, completed_at: result.completedAt }) }).catch(() => undefined);
    }
  };
  const submitResponse = () => {
    const nextFeedback = analyzeResponse(response);
    setFeedback(nextFeedback);
    if (questionIndex === interviewQuestions.length - 1) saveScorecard(nextFeedback);
  };
  const continueInterview = () => { setQuestionIndex((current) => current + 1); setResponse(""); setFeedback(null); };
  const resetInterview = () => { setInterviewStarted(false); setQuestionIndex(0); setResponse(""); setFeedback(null); setScorecard(null); };

  return <div className="space-y-6 pb-16"><div className="flex flex-col justify-between gap-4 md:flex-row md:items-end"><div><button className="mb-4 flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-blue-600"><ArrowRight className="size-3.5 rotate-180" /> Student workspace</button><p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-blue-600"><Target className="size-4" /> Placement readiness</p><h1 className="text-2xl font-bold tracking-tight text-slate-950 md:text-3xl">Career readiness studio</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Turn your current strengths into a clear plan for the role you want next.</p></div><label className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-sm"><span className="text-xs font-bold text-slate-500">Target role</span><select aria-label="Target job profile" value={targetRole} onChange={(event) => setTargetRole(event.target.value as TargetRole)} className="bg-transparent text-sm font-bold text-slate-800 outline-none"><option>Full Stack Developer</option><option>Data Scientist</option></select><ChevronDown className="size-4 text-slate-400" /></label></div><section className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]"><div className={cardClass}><SectionTitle title="Skill matrix" caption={`Current skills compared with the ${targetRole} benchmark.`} /><div className="mt-5 flex flex-col items-center gap-5 sm:flex-row"><SkillRadar skills={skills} /><div className="w-full space-y-3 sm:w-44"><div className="flex items-center gap-2 text-xs font-semibold text-slate-600"><span className="size-2.5 rounded-full bg-blue-500" /> Your current level</div><div className="flex items-center gap-2 text-xs font-semibold text-slate-600"><span className="size-2.5 rounded-full bg-blue-200" /> Role benchmark</div><div className="mt-4 rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-500"><span className="font-bold text-slate-800">Insight:</span> Your strongest signal is {skills.toSorted((a, b) => b.current - a.current)[0].name}. Close the largest gap in {gaps[0].name} next.</div></div></div></div><div className={cardClass}><SectionTitle title="Gap analysis" caption="The smallest, highest-impact improvements for your target role." /><div className="mt-5 space-y-4">{gaps.map((skill) => <div key={skill.name}><div className="mb-2 flex items-center justify-between text-xs"><span className="font-bold text-slate-700">{skill.name}</span><span className="font-bold text-slate-900">{skill.current}% <span className="font-normal text-slate-400">/ {skill.target}% target</span></span></div><div className="relative h-2 overflow-hidden rounded-full bg-slate-100"><div className="absolute inset-y-0 left-0 rounded-full bg-blue-100" style={{ width: `${skill.target}%` }} /><div className="absolute inset-y-0 left-0 rounded-full bg-blue-500" style={{ width: `${skill.current}%` }} /></div><p className="mt-1 text-[10px] font-semibold text-amber-600">{skill.target - skill.current > 20 ? "Priority gap" : "Keep building"} · {skill.target - skill.current} points to target</p></div>)}</div></div></section><section className={cardClass}><div className="flex flex-wrap items-end justify-between gap-3"><SectionTitle title="Recommended learning paths" caption="Short, practical paths generated from your largest gaps." /><span className="flex items-center gap-1.5 text-xs font-bold text-emerald-600"><Sparkles className="size-3.5" /> AI matched</span></div><div className="mt-5 grid gap-4 md:grid-cols-2">{paths.map((path) => <article key={path.title} className="rounded-2xl border border-slate-200 p-4 transition hover:border-blue-200 hover:shadow-sm"><div className="flex items-start justify-between"><span className="flex size-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600"><Zap className="size-5" /></span><span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-slate-400"><Clock3 className="size-3" /> {path.duration}</span></div><h3 className="mt-4 text-sm font-bold text-slate-900">{path.title}</h3><p className="mt-2 text-xs leading-5 text-slate-500">{path.detail}</p><div className="mt-4 flex flex-wrap gap-2">{path.skills.map((skill) => <span key={skill} className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-600">{skill}</span>)}</div><button onClick={() => setStartedPath(path.title)} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-50 py-2.5 text-xs font-bold text-blue-700 hover:bg-blue-100">{startedPath === path.title ? <><Check className="size-3.5" /> Path added to plan</> : <>Start this path <ArrowRight className="size-3.5" /></>}</button></article>)}</div></section><section className={`${cardClass} overflow-hidden bg-slate-950 text-white`}><div className="flex flex-col justify-between gap-5 md:flex-row md:items-start"><div><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-blue-300"><Sparkles className="size-4" /> AI mock interviewer</div><h2 className="mt-3 text-2xl font-bold tracking-tight">Practice the answer before it matters.</h2><p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">Respond by typing or using your microphone. IntelliLearn will score clarity, technical accuracy, and give you one concrete improvement.</p></div>{!interviewStarted && <Button onClick={() => setInterviewStarted(true)} className="h-11 rounded-xl bg-blue-500 px-4 font-bold text-white hover:bg-blue-400"><PlayCircle className="size-4" /> Start mock interview</Button>}</div>{interviewStarted && !scorecard && <div className="mt-7 grid gap-6 lg:grid-cols-[1fr_280px]"><div className="rounded-2xl bg-white p-5 text-slate-900"><div className="flex items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-600">Question {questionIndex + 1} of {interviewQuestions.length}</p><h3 className="mt-3 text-lg font-bold leading-7">{interviewQuestions[questionIndex]}</h3></div><span className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold text-blue-700">{targetRole}</span></div><label className="mt-5 block"><span className="mb-2 block text-xs font-bold text-slate-600">Your response</span><textarea aria-label="Interview response" value={response} onChange={(event) => setResponse(event.target.value)} rows={6} placeholder="Structure your answer with the context, decision, and result..." className="w-full resize-none rounded-xl border border-slate-200 px-3.5 py-3 text-sm leading-6 outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-50" /></label><div className="mt-3 flex flex-wrap items-start justify-between gap-3"><SpeechButton onTranscript={setResponse} /><div className="flex gap-2">{feedback && <Button type="button" onClick={continueInterview} className="h-10 rounded-xl bg-slate-900 px-4 text-xs font-bold text-white hover:bg-slate-800">Next question <ArrowRight className="size-3.5" /></Button>}{!feedback && <Button type="button" onClick={submitResponse} disabled={!response.trim()} className="h-10 rounded-xl bg-blue-500 px-4 text-xs font-bold text-white hover:bg-blue-600 disabled:opacity-50"><Send className="size-3.5" /> Evaluate response</Button>}</div></div>{feedback && <div className="mt-5 rounded-xl border border-blue-100 bg-blue-50 p-4"><p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-700">Real-time feedback</p><p className="mt-2 text-sm font-semibold text-slate-800">{feedback.note}</p><div className="mt-4 grid grid-cols-2 gap-3"><div><div className="mb-1 flex justify-between text-[10px] font-bold text-slate-500"><span>Clarity</span><span>{feedback.clarity}%</span></div><div className="h-1.5 rounded-full bg-blue-100"><div className="h-full rounded-full bg-blue-500" style={{ width: `${feedback.clarity}%` }} /></div></div><div><div className="mb-1 flex justify-between text-[10px] font-bold text-slate-500"><span>Technical accuracy</span><span>{feedback.technical}%</span></div><div className="h-1.5 rounded-full bg-violet-100"><div className="h-full rounded-full bg-violet-500" style={{ width: `${feedback.technical}%` }} /></div></div></div><ul className="mt-4 space-y-1 text-xs text-slate-600">{feedback.areas.map((area) => <li key={area} className="flex gap-2"><Lightbulb className="mt-0.5 size-3.5 shrink-0 text-amber-500" />{area}</li>)}</ul></div>}</div><aside className="rounded-2xl border border-slate-800 bg-slate-900 p-5"><div className="flex items-center gap-2 text-xs font-bold text-slate-300"><Volume2 className="size-4 text-blue-400" /> Interview coach</div><div className="mt-5 space-y-4 text-xs leading-5 text-slate-400"><p>Take a breath. A clear story is more memorable than a perfect one.</p><div className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-400" /> Mention your specific contribution.</div><div className="flex gap-2"><CheckCircle2 className="mt-5 size-4 shrink-0 text-emerald-400" /> End with measurable impact.</div></div></aside></div>}{scorecard && <div className="mt-7 rounded-2xl bg-white p-5 text-slate-900"><div className="flex flex-col justify-between gap-4 md:flex-row md:items-center"><div><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-emerald-600"><Trophy className="size-4" /> Interview complete</div><h3 className="mt-3 text-xl font-bold">Your performance scorecard</h3><p className="mt-1 text-sm text-slate-500">Saved to your profile and ready for placement review.</p></div><div className="flex size-20 flex-col items-center justify-center rounded-full border-8 border-emerald-400"><span className="text-xl font-bold">{scorecard.overall}</span><span className="text-[9px] font-bold text-slate-400">/100</span></div></div><div className="mt-6 grid gap-3 sm:grid-cols-3"><div className="rounded-xl bg-blue-50 p-4"><p className="text-xs font-bold text-blue-700">Response clarity</p><p className="mt-1 text-2xl font-bold text-slate-900">{scorecard.clarity}%</p></div><div className="rounded-xl bg-violet-50 p-4"><p className="text-xs font-bold text-violet-700">Technical accuracy</p><p className="mt-1 text-2xl font-bold text-slate-900">{scorecard.technical}%</p></div><div className="rounded-xl bg-amber-50 p-4"><p className="text-xs font-bold text-amber-700">Focus next on</p><p className="mt-1 text-sm font-bold text-slate-800">{scorecard.improvementAreas[0]}</p></div></div><button onClick={resetInterview} className="mt-5 text-xs font-bold text-blue-600 hover:text-blue-700">Practice another interview <ArrowRight className="ml-1 inline size-3.5" /></button></div>}</section><div className="flex items-center gap-2 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-xs text-blue-900"><UsersRound className="size-4 text-blue-600" /><span><strong>Placement-ready profile:</strong> completed scorecards are visible to Placement Officers and Recruiters in your student profile.</span></div></div>;
}
