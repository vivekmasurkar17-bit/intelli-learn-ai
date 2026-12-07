"use client";

import { useMemo, useState } from "react";
import { Search, Target, UsersRound } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useSupabaseQuery } from "@/hooks/use-supabase-query";
import { hasSupabaseConfig } from "@/lib/supabase";

export type RecruiterView =
  | "recruiter-overview"
  | "recruiter-search"
  | "recruiter-open-roles"
  | "recruiter-shortlisted"
  | "recruiter-campus-visits";

type StudentProfileRow = {
  id: string;
  user_id: string;
  roll_number: string | null;
  cgpa: number | null;
  attendance_percentage: number | null;
  skills: string[] | null;
  academic_year: string | null;
};

type UserRow = {
  id: string;
  full_name: string | null;
  name: string | null;
  email: string;
  department: string | null;
};

type PredictionRow = {
  student_id: string;
  predicted_sgpa: number | null;
  predicted_percentage: number | null;
  risk_level: string;
};

const cardClass = "rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/30 md:p-6";

function Header({ eyebrow, title, caption, icon: Icon }: { eyebrow: string; title: string; caption: string; icon: LucideIcon }) {
  return (
    <div>
      <p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-blue-600">
        <Icon className="size-4" /> {eyebrow}
      </p>
      <h1 className="text-2xl font-bold tracking-tight text-slate-950 md:text-3xl">{title}</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">{caption}</p>
    </div>
  );
}

function StatCard({ label, value, detail, icon: Icon, tone }: { label: string; value: string; detail: string; icon: LucideIcon; tone: string }) {
  return (
    <div className={cardClass}>
      <span className={`flex size-10 items-center justify-center rounded-xl ${tone}`}>
        <Icon className="size-5" />
      </span>
      <p className="mt-5 text-2xl font-bold tracking-tight text-slate-950">{value}</p>
      <p className="mt-1 text-sm font-semibold text-slate-600">{label}</p>
      <p className="mt-2 text-xs font-medium text-emerald-600">{detail}</p>
    </div>
  );
}

export function RecruiterDashboard({ view = "recruiter-overview" }: { view?: RecruiterView }) {
  const [query, setQuery] = useState("");
  const [minimumCgpa, setMinimumCgpa] = useState("0");

  const profilesQuery = useSupabaseQuery<StudentProfileRow[]>("student_profiles?select=*&order=cgpa.desc.nullslast", [], { enabled: hasSupabaseConfig, intervalMs: 15000 });
  const usersQuery = useSupabaseQuery<UserRow[]>("users?role=eq.student&select=id,full_name,name,email,department", [], { enabled: hasSupabaseConfig, intervalMs: 15000 });
  const predictionsQuery = useSupabaseQuery<PredictionRow[]>("performance_predictions?select=student_id,predicted_sgpa,predicted_percentage,risk_level", [], { enabled: hasSupabaseConfig, intervalMs: 15000 });

  const userMap = useMemo(() => new Map(usersQuery.data.map((u) => [u.id, u])), [usersQuery.data]);
  const predictionMap = useMemo(() => new Map(predictionsQuery.data.map((p) => [p.student_id, p])), [predictionsQuery.data]);

  const candidates = useMemo(() => {
    return profilesQuery.data
      .map((sp) => {
        const u = userMap.get(sp.user_id);
        const pred = predictionMap.get(sp.user_id);
        const name = u?.full_name || u?.name || u?.email || sp.roll_number || "Student";
        return {
          id: sp.id,
          name,
          department: u?.department ?? "Computer Science",
          skills: (sp.skills ?? []).join(" · ") || "No skills listed yet",
          cgpa: sp.cgpa ?? 0,
          predictedScore: pred?.predicted_percentage ?? null,
          riskLevel: pred?.risk_level ?? "low",
        };
      })
      .filter((c) => {
        const haystack = `${c.name} ${c.department} ${c.skills}`.toLowerCase();
        return haystack.includes(query.toLowerCase()) && c.cgpa >= Number(minimumCgpa);
      });
  }, [profilesQuery.data, userMap, predictionMap, query, minimumCgpa]);

  if (view === "recruiter-open-roles" || view === "recruiter-shortlisted" || view === "recruiter-campus-visits") {
    return (
      <div className="space-y-6 pb-10">
        <Header eyebrow="Hiring pipeline" title="Recruiter Pipeline" caption="Live talent discovery is active in Talent search." icon={Target} />
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center">
          <p className="text-sm font-bold text-slate-800">Coming in Phase II</p>
          <p className="mt-2 text-xs text-slate-500">Open roles, interview scheduling, and campus visits will launch in Phase II.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-10">
      <Header
        eyebrow="Talent intelligence"
        title={view === "recruiter-search" ? "Talent search" : "Recruiter workspace"}
        caption="Explore verified student academic profiles and performance predictions from Supabase."
        icon={Search}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Student Profiles" value={String(profilesQuery.data.length)} detail="Live student_profiles" icon={UsersRound} tone="bg-blue-50 text-blue-600" />
        <StatCard label="Matching Filters" value={String(candidates.length)} detail="Filtered pool" icon={Target} tone="bg-violet-50 text-violet-600" />
        <StatCard label="Predictions Loaded" value={String(predictionsQuery.data.length)} detail="From performance_predictions" icon={Search} tone="bg-emerald-50 text-emerald-600" />
      </div>

      <section className={cardClass}>
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h2 className="text-base font-bold text-slate-900">Candidate pool</h2>
            <p className="mt-1 text-sm text-slate-500">Live records from `student_profiles` and `users`.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <input
              aria-label="Search student profiles"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, dept, or skill"
              className="h-10 rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-blue-400"
            />
            <select
              aria-label="Minimum CGPA"
              value={minimumCgpa}
              onChange={(e) => setMinimumCgpa(e.target.value)}
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-bold text-slate-700"
            >
              <option value="0">Any CGPA</option>
              <option value="7">7.0+</option>
              <option value="8">8.0+</option>
              <option value="9">9.0+</option>
            </select>
          </div>
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-3">
          {profilesQuery.loading ? (
            <p className="col-span-full py-8 text-center text-sm text-slate-500">Loading student profiles…</p>
          ) : candidates.length === 0 ? (
            <p className="col-span-full rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
              No student academic records found yet.
            </p>
          ) : (
            candidates.map((c) => (
              <article key={c.id} className="rounded-2xl border border-slate-200 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{c.name}</h3>
                    <p className="mt-0.5 text-xs text-slate-500">{c.department}</p>
                  </div>
                  <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700">
                    CGPA {c.cgpa || "—"}
                  </span>
                </div>
                <p className="mt-3 text-xs text-slate-600">{c.skills}</p>
                {c.predictedScore != null && (
                  <p className="mt-3 text-xs font-semibold text-emerald-700">
                    Predicted Score: {c.predictedScore}%
                  </p>
                )}
              </article>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
