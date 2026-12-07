"use client";

import { useEffect, useMemo, useState } from "react";
import { Activity, BarChart3, BriefcaseBusiness, Building2, CheckCircle2, Search, ShieldCheck, UsersRound } from "lucide-react";
import { useSupabaseQuery } from "@/hooks/use-supabase-query";
import { hasSupabaseConfig } from "@/lib/supabase";

const card = "rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/30 md:p-6";

type StudentProfileRow = {
  id: string;
  user_id: string;
  roll_number: string | null;
  academic_year: string | null;
  current_semester: number | null;
  cgpa: number | null;
  attendance_percentage: number | null;
  skills: string[] | null;
};

type UserRow = {
  id: string;
  full_name: string | null;
  name: string | null;
  email: string;
  department: string | null;
  role: string;
};

type PredictionRow = {
  id: string;
  student_id: string;
  predicted_sgpa: number | null;
  predicted_percentage: number | null;
  risk_level: string;
};

type WeakAreaRow = {
  id: string;
  student_id: string;
  topic: string;
  severity: string;
  current_score: number | null;
  target_score: number | null;
};

function Metric({
  label,
  value,
  detail,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  detail: string;
  icon: typeof Activity;
  tone: string;
}) {
  return (
    <div className={card}>
      <span className={`flex size-10 items-center justify-center rounded-xl ${tone}`}>
        <Icon className="size-5" />
      </span>
      <p className="mt-5 text-2xl font-bold text-slate-950">{value}</p>
      <p className="mt-1 text-sm font-semibold text-slate-600">{label}</p>
      <p className="mt-2 text-xs font-medium text-emerald-600">{detail}</p>
    </div>
  );
}

function Title({ title, caption }: { title: string; caption: string }) {
  return (
    <div>
      <h2 className="text-base font-bold text-slate-900">{title}</h2>
      <p className="mt-1 text-sm text-slate-500">{caption}</p>
    </div>
  );
}

export function PlacementOfficerDashboard() {
  const [section, setSection] = useState("placement-students");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const sync = () => {
      const hash = window.location.hash.slice(1);
      if (hash.startsWith("placement-")) setSection(hash);
    };
    sync();
    window.addEventListener("workspace-view-changed", sync);
    return () => window.removeEventListener("workspace-view-changed", sync);
  }, []);

  const profilesQuery = useSupabaseQuery<StudentProfileRow[]>("student_profiles?select=*&order=cgpa.desc.nullslast", [], { enabled: hasSupabaseConfig, intervalMs: 15000 });
  const usersQuery = useSupabaseQuery<UserRow[]>("users?role=eq.student&select=id,full_name,name,email,department,role", [], { enabled: hasSupabaseConfig, intervalMs: 15000 });
  const predictionsQuery = useSupabaseQuery<PredictionRow[]>("performance_predictions?select=*&order=predicted_at.desc", [], { enabled: hasSupabaseConfig, intervalMs: 15000 });
  const weakAreasQuery = useSupabaseQuery<WeakAreaRow[]>("weak_areas?select=*&order=detected_at.desc", [], { enabled: hasSupabaseConfig, intervalMs: 15000 });

  const userMap = useMemo(() => new Map(usersQuery.data.map((u) => [u.id, u])), [usersQuery.data]);
  const predictionMap = useMemo(() => {
    const map = new Map<string, PredictionRow>();
    for (const p of predictionsQuery.data) {
      if (!map.has(p.student_id)) map.set(p.student_id, p);
    }
    return map;
  }, [predictionsQuery.data]);

  const students = useMemo(() => {
    return profilesQuery.data
      .map((sp) => {
        const u = userMap.get(sp.user_id);
        const pred = predictionMap.get(sp.user_id);
        return {
          id: sp.id,
          userId: sp.user_id,
          name: u?.full_name || u?.name || u?.email || sp.roll_number || "Student",
          email: u?.email ?? "",
          department: u?.department ?? "Unassigned",
          rollNumber: sp.roll_number ?? "—",
          cgpa: sp.cgpa ?? 0,
          attendance: sp.attendance_percentage ?? 0,
          riskLevel: pred?.risk_level ?? "low",
          predictedSgpa: pred?.predicted_sgpa,
        };
      })
      .filter((s) => `${s.name} ${s.rollNumber} ${s.department}`.toLowerCase().includes(search.toLowerCase()));
  }, [profilesQuery.data, userMap, predictionMap, search]);

  const eligibleCount = students.filter((s) => s.cgpa >= 7).length;
  const atRiskCount = predictionsQuery.data.filter((p) => p.risk_level !== "low").length;

  const items = [
    { key: "placement-students", label: "Student pool", icon: UsersRound },
    { key: "placement-readiness", label: "Readiness insights", icon: BarChart3 },
    { key: "placement-drives", label: "Placement drives", icon: BriefcaseBusiness },
    { key: "placement-companies", label: "Partner companies", icon: Building2 },
  ];

  return (
    <div className="space-y-6 pb-10">
      <div>
        <p className="mb-2 text-xs font-bold uppercase tracking-wider text-blue-600">Placement operations</p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-950">Placement Officer workspace</h1>
        <p className="mt-2 text-sm text-slate-500">Live student academic profiles, performance predictions, and weak-area readiness.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Student Profiles" value={String(profilesQuery.data.length)} detail="Live student_profiles" icon={UsersRound} tone="bg-blue-50 text-blue-600" />
        <Metric label="Eligible (CGPA >= 7.0)" value={String(eligibleCount)} detail="Verified academic records" icon={CheckCircle2} tone="bg-emerald-50 text-emerald-600" />
        <Metric label="At-Risk Predictions" value={String(atRiskCount)} detail="From performance_predictions" icon={Activity} tone="bg-amber-50 text-amber-600" />
        <Metric label="Weak Areas Flagged" value={String(weakAreasQuery.data.length)} detail="From weak_areas" icon={BarChart3} tone="bg-violet-50 text-violet-600" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <nav className={`${card} h-fit space-y-1`}>
          {items.map(({ key, label, icon: Icon }) => (
            <button
              type="button"
              key={key}
              onClick={() => {
                window.history.replaceState({}, "", `#${key}`);
                setSection(key);
              }}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold ${section === key ? "bg-blue-500 text-white" : "text-slate-600 hover:bg-slate-50"}`}
            >
              <Icon className="size-4" />
              {label}
            </button>
          ))}
        </nav>

        <section className={card}>
          {section === "placement-students" && (
            <>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <Title title="Student pool" caption="Live student academic profiles permitted by RLS." />
                <label className="relative">
                  <Search className="absolute left-3 top-3 size-4 text-slate-400" />
                  <input aria-label="Search students" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name or roll no." className="h-10 rounded-xl border border-slate-200 pl-9 pr-3 text-sm outline-none focus:border-blue-400" />
                </label>
              </div>
              {profilesQuery.loading ? (
                <p className="mt-6 text-sm text-slate-500">Loading student profiles…</p>
              ) : students.length === 0 ? (
                <p className="mt-6 rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                  No student academic records found yet.
                </p>
              ) : (
                <div className="mt-5 overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        <th className="pb-3">Name</th><th className="pb-3">Roll No</th><th className="pb-3">Department</th><th className="pb-3">CGPA</th><th className="pb-3">Attendance</th><th className="pb-3">Risk</th>
                      </tr>
                    </thead>
                    <tbody>
                      {students.map((s) => (
                        <tr key={s.id} className="border-b border-slate-50 last:border-0">
                          <td className="py-3 font-bold text-slate-900">{s.name}</td>
                          <td className="py-3 text-slate-600">{s.rollNumber}</td>
                          <td className="py-3 text-slate-600">{s.department}</td>
                          <td className="py-3 font-bold text-slate-800">{s.cgpa || "—"}</td>
                          <td className="py-3 text-slate-600">{s.attendance ? `${s.attendance}%` : "—"}</td>
                          <td className="py-3">
                            <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${s.riskLevel === "low" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                              {s.riskLevel === "low" ? "On Track" : "At Risk"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {section === "placement-readiness" && (
            <>
              <Title title="Readiness & Weak Area Insights" caption="Live weak areas detected across student academic records." />
              {weakAreasQuery.data.length === 0 ? (
                <p className="mt-6 rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                  No weak area records detected yet.
                </p>
              ) : (
                <div className="mt-5 space-y-2.5">
                  {weakAreasQuery.data.slice(0, 12).map((w) => (
                    <div key={w.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 p-3 text-xs">
                      <div>
                        <p className="font-bold text-slate-900">{w.topic}</p>
                        <p className="mt-0.5 text-slate-500">Score: {w.current_score ?? 0}% / Target: {w.target_score ?? 60}%</p>
                      </div>
                      <span className="rounded-full bg-amber-50 px-2.5 py-1 font-bold uppercase text-amber-700">{w.severity}</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {(section === "placement-drives" || section === "placement-companies") && (
            <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center">
              <p className="text-sm font-bold text-slate-800">Coming in Phase II</p>
              <p className="mt-2 text-xs text-slate-500">
                Placement drives & Partner company knowledge base are scheduled for Phase II.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export function AdminConsole() {
  return (
    <div className="space-y-6">
      <Title title="Admin Console" caption="Manage platform access, settings, and live user accounts." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="RBAC Roles" value="5" detail="Student · Teacher · Officer · Recruiter · Admin" icon={ShieldCheck} tone="bg-violet-50 text-violet-600" />
        <Metric label="Platform status" value="Operational" detail="Stage I Active" icon={CheckCircle2} tone="bg-emerald-50 text-emerald-600" />
      </div>
    </div>
  );
}
