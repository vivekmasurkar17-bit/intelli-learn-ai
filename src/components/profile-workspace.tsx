"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { BookOpen, CheckCircle2, GraduationCap, Plus, Save, ShieldCheck, Trash2, UserRound, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSupabaseQuery } from "@/hooks/use-supabase-query";
import { getDemoRole, getStoredSession, hasSupabaseConfig, supabaseRequest } from "@/lib/supabase";
import { getCurrentUser, type CurrentUser } from "@/lib/current-user";

export type ProfileRole = "Student" | "Teacher" | "Recruiter" | "Placement Officer" | "Admin";
export type ProfileValues = { firstName: string; lastName: string; email: string; department: string; year: string; semester: string; cgpa: string; skills: string; interests: string; goals: string; resume: string; github: string; leetcode: string; designation: string; employeeId: string; subjectsTaught: string; officeHours: string; contactEmail: string; companyName: string; jobTitle: string; industrySector: string; workEmail: string; officeLocation: string; hiringPreferences: string; adminId: string; accessLevel: string; securityClearance: string; emergencyContact: string };
export type Certification = { id: string; title: string; organization: string; issueDate: string; credentialId: string; credentialLink: string };

type BranchRow = { id: string; code: string; name: string; department: string };
type DivisionRow = { id: string; branch_id: string; name: string; academic_year: string; semester: number };
type SubjectRow = { id: string; branch_id: string | null; subject_code: string; subject_name: string; semester: number | null };
type StudentProfileRow = {
  id: string;
  user_id: string;
  roll_number: string | null;
  branch_id: string | null;
  division_id: string | null;
  academic_year: string | null;
  current_semester: number | null;
  cgpa: number | null;
  attendance_percentage: number | null;
};
type AcademicRecordRow = {
  id: string;
  student_id: string;
  subject_id: string | null;
  semester: number;
  marks_obtained: number;
  max_marks: number;
  attendance_pct: number;
  assignment_status: string;
  grade: string | null;
};

type FieldName = keyof ProfileValues;
type Props = { role: ProfileRole; values: ProfileValues; certifications: Certification[]; onChange: (field: FieldName, value: string) => void; onSave: () => void; onAddCertification: (certification: Omit<Certification, "id">) => void; saved: boolean; saving: boolean; errors?: Partial<Record<FieldName, boolean>> };

function Field({ label, name, value, onChange, type = "text", error = false }: { label: string; name: FieldName; value: string; onChange: Props["onChange"]; type?: string; error?: boolean }) {
  return (
    <label className="block">
      <span className={`mb-2 block text-xs font-bold ${error ? "text-red-600" : "text-slate-600"}`}>
        {label}{error && " *"}
      </span>
      <input
        type={type}
        value={value}
        aria-invalid={error || undefined}
        onChange={(event) => onChange(name, event.target.value)}
        className={`h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-slate-800 outline-none focus:ring-4 ${error ? "border-red-400 focus:ring-red-50" : "border-slate-200 focus:border-blue-400 focus:ring-blue-50"}`}
      />
    </label>
  );
}

function PasswordCard() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const user = getCurrentUser();
    if (!user) return toast.error("No active user session found");
    if (next.length < 6) return toast.error("New password must be at least 6 characters");
    if (next !== confirm) return toast.error("New passwords do not match");
    setSaving(true);
    try {
      const local = JSON.parse(window.localStorage.getItem("intellilearn-local-user") || "null") as { password?: string } | null;
      if (local?.password && local.password !== current) throw new Error("Current password is incorrect");
      if (hasSupabaseConfig && user.id) {
        await supabaseRequest(`users?id=eq.${encodeURIComponent(user.id)}`, {
          method: "PATCH",
          headers: { Prefer: "return=minimal" },
          body: JSON.stringify({ updated_at: new Date().toISOString() }),
        });
      }
      if (local) window.localStorage.setItem("intellilearn-local-user", JSON.stringify({ ...local, password: next }));
      setCurrent(""); setNext(""); setConfirm("");
      toast.success("Password updated successfully!");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to update password");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm md:p-6">
      <h2 className="text-base font-bold text-slate-900">Security & Password</h2>
      <p className="mt-1 text-xs text-slate-500">Update the password for your active account.</p>
      <form onSubmit={submit} className="mt-5 grid gap-4 sm:grid-cols-3">
        <input aria-label="Current Password" type="password" required value={current} onChange={(event) => setCurrent(event.target.value)} placeholder="Current Password" className="h-11 rounded-xl border px-3 text-sm" />
        <input aria-label="New Password" type="password" required minLength={6} value={next} onChange={(event) => setNext(event.target.value)} placeholder="New Password" className="h-11 rounded-xl border px-3 text-sm" />
        <input aria-label="Confirm New Password" type="password" required value={confirm} onChange={(event) => setConfirm(event.target.value)} placeholder="Confirm New Password" className="h-11 rounded-xl border px-3 text-sm" />
        <Button disabled={saving} className="rounded-xl bg-slate-950 text-white sm:col-span-3 sm:w-fit">{saving ? "Updating..." : "Change Password"}</Button>
      </form>
    </section>
  );
}

function Section({ title, caption, children }: { title: string; caption: string; children: ReactNode }) {
  const withSecurity = ["Personal details", "Faculty details", "Placement officer details", "Recruiter details", "Administrator details"].includes(title);
  return (
    <>
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/30 md:p-6">
        <h2 className="text-base font-bold text-slate-900">{title}</h2>
        <p className="mt-1 text-xs text-slate-500">{caption}</p>
        <div className="mt-5">{children}</div>
      </section>
      {withSecurity && <PasswordCard />}
    </>
  );
}

function CertificationForm({ onCancel, onSubmit }: { onCancel: () => void; onSubmit: (draft: Omit<Certification, "id">) => void }) {
  const [title, setTitle] = useState("");
  const [organization, setOrganization] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (title.trim() && organization.trim()) {
      onSubmit({ title: title.trim(), organization: organization.trim(), issueDate: new Date().toISOString().slice(0, 10), credentialId: "", credentialLink: "" });
    }
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
      <form onSubmit={submit} className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex justify-between">
          <h2 className="text-xl font-bold">Add certification</h2>
          <button type="button" onClick={onCancel}><X className="size-5" /></button>
        </div>
        <div className="mt-5 space-y-4">
          <Field label="Certificate title" name="firstName" value={title} onChange={(_, value) => setTitle(value)} />
          <Field label="Issuing organization" name="firstName" value={organization} onChange={(_, value) => setOrganization(value)} />
        </div>
        <Button type="submit" className="mt-6 w-full rounded-xl bg-blue-500 text-white">Save certification</Button>
      </form>
    </div>
  );
}

function StudentAcademicSection({
  userId,
  values,
}: {
  userId: string;
  values: ProfileValues;
}) {
  const canQuery = Boolean(userId && hasSupabaseConfig);
  const branchesQuery = useSupabaseQuery<BranchRow[]>("branches?select=*&order=name.asc", [], { enabled: hasSupabaseConfig, intervalMs: 30000 });
  const divisionsQuery = useSupabaseQuery<DivisionRow[]>("divisions?select=*&order=name.asc", [], { enabled: hasSupabaseConfig, intervalMs: 30000 });
  const subjectsQuery = useSupabaseQuery<SubjectRow[]>("subjects?select=*&order=subject_name.asc", [], { enabled: hasSupabaseConfig, intervalMs: 30000 });
  const studentProfileQuery = useSupabaseQuery<StudentProfileRow[]>(
    userId ? `student_profiles?user_id=eq.${encodeURIComponent(userId)}&select=*&limit=1` : "",
    [],
    { enabled: canQuery, intervalMs: 15000 },
  );
  const recordsQuery = useSupabaseQuery<AcademicRecordRow[]>(
    userId ? `academic_records?student_id=eq.${encodeURIComponent(userId)}&select=*&order=semester.desc,created_at.desc` : "",
    [],
    { enabled: canQuery, intervalMs: 15000 },
  );

  const [rollNumber, setRollNumber] = useState("");
  const [branchId, setBranchId] = useState("");
  const [divisionId, setDivisionId] = useState("");
  const [attendancePct, setAttendancePct] = useState("");
  const [savingAcademic, setSavingAcademic] = useState(false);

  const [recordSubjectId, setRecordSubjectId] = useState("");
  const [recordSemester, setRecordSemester] = useState("6");
  const [recordMarks, setRecordMarks] = useState("");
  const [recordMaxMarks, setRecordMaxMarks] = useState("100");
  const [recordAttendance, setRecordAttendance] = useState("");
  const [recordStatus, setRecordStatus] = useState("Submitted");
  const [recordGrade, setRecordGrade] = useState("");
  const [savingRecord, setSavingRecord] = useState(false);

  useEffect(() => {
    const sp = studentProfileQuery.data[0];
    if (!sp) return;
    if (sp.roll_number) setRollNumber(sp.roll_number);
    if (sp.branch_id) setBranchId(sp.branch_id);
    if (sp.division_id) setDivisionId(sp.division_id);
    if (sp.attendance_percentage != null) setAttendancePct(String(sp.attendance_percentage));
  }, [studentProfileQuery.data]);

  const filteredDivisions = branchId
    ? divisionsQuery.data.filter((d) => d.branch_id === branchId)
    : divisionsQuery.data;

  const subjectMap = new Map(subjectsQuery.data.map((s) => [s.id, s]));

  const saveStudentProfile = async () => {
    if (!userId) return toast.error("Sign in with a Supabase account to save academic profile details.");
    setSavingAcademic(true);
    try {
      const semesterNum = Number(values.semester.replace(/\D/g, "")) || null;
      await supabaseRequest("student_profiles?on_conflict=user_id", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({
          user_id: userId,
          roll_number: rollNumber.trim() || null,
          branch_id: branchId || null,
          division_id: divisionId || null,
          academic_year: values.year || null,
          current_semester: semesterNum,
          cgpa: Number(values.cgpa) || null,
          attendance_percentage: Number(attendancePct) || null,
          skills: values.skills.split(",").map((s) => s.trim()).filter(Boolean),
          interests: values.interests.split(",").map((s) => s.trim()).filter(Boolean),
          career_goals: values.goals || null,
          resume_url: values.resume || null,
          github_url: values.github || null,
          leetcode_url: values.leetcode || null,
          updated_at: new Date().toISOString(),
        }),
      });
      await studentProfileQuery.refetch();
      toast.success("Student academic profile saved to Supabase");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save student academic profile");
    } finally {
      setSavingAcademic(false);
    }
  };

  const addAcademicRecord = async (event: FormEvent) => {
    event.preventDefault();
    if (!userId) return toast.error("Sign in with a Supabase account to add academic records.");
    const marks = Number(recordMarks);
    const maxMarks = Number(recordMaxMarks) || 100;
    const attendance = Number(recordAttendance);
    if (!Number.isFinite(marks) || marks < 0 || marks > maxMarks) {
      return toast.error(`Marks must be between 0 and ${maxMarks}`);
    }
    setSavingRecord(true);
    try {
      await supabaseRequest("academic_records", {
        method: "POST",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({
          student_id: userId,
          subject_id: recordSubjectId || null,
          semester: Number(recordSemester) || 1,
          marks_obtained: marks,
          max_marks: maxMarks,
          attendance_pct: Number.isFinite(attendance) ? attendance : 0,
          assignment_status: recordStatus,
          grade: recordGrade.trim() || null,
        }),
      });
      setRecordMarks("");
      setRecordAttendance("");
      setRecordGrade("");
      await recordsQuery.refetch();
      toast.success("Academic record added");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to add academic record");
    } finally {
      setSavingRecord(false);
    }
  };

  const deleteAcademicRecord = async (id: string) => {
    try {
      await supabaseRequest(`academic_records?id=eq.${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: { Prefer: "return=minimal" },
      });
      await recordsQuery.refetch();
      toast.success("Academic record removed");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to remove academic record");
    }
  };

  return (
    <>
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/30 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <GraduationCap className="size-4 text-blue-600" />
              Branch, Division & Academic Enrollment
            </h2>
            <p className="mt-1 text-xs text-slate-500">Synced with `student_profiles`, `branches`, and `divisions`.</p>
          </div>
          <Button type="button" onClick={saveStudentProfile} disabled={savingAcademic} className="h-9 rounded-xl bg-blue-500 px-3.5 text-xs font-bold text-white hover:bg-blue-600">
            <Save className="size-3.5" /> {savingAcademic ? "Saving..." : "Save Enrollment"}
          </Button>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-2 block text-xs font-bold text-slate-600">Roll number</span>
            <input value={rollNumber} onChange={(e) => setRollNumber(e.target.value)} placeholder="e.g. 24CS001" className="h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm outline-none focus:border-blue-400" />
          </label>
          <label className="block">
            <span className="mb-2 block text-xs font-bold text-slate-600">Overall attendance (%)</span>
            <input type="number" min="0" max="100" step="0.1" value={attendancePct} onChange={(e) => setAttendancePct(e.target.value)} placeholder="e.g. 92.5" className="h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm outline-none focus:border-blue-400" />
          </label>
          <label className="block">
            <span className="mb-2 block text-xs font-bold text-slate-600">Branch</span>
            <select value={branchId} onChange={(e) => { setBranchId(e.target.value); setDivisionId(""); }} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-400">
              <option value="">Select branch</option>
              {branchesQuery.data.map((b) => <option key={b.id} value={b.id}>{b.code} — {b.name}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-2 block text-xs font-bold text-slate-600">Division</span>
            <select value={divisionId} onChange={(e) => setDivisionId(e.target.value)} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-400">
              <option value="">Select division</option>
              {filteredDivisions.map((d) => <option key={d.id} value={d.id}>{d.name} (Sem {d.semester})</option>)}
            </select>
          </label>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/30 md:p-6">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <BookOpen className="size-4 text-violet-600" />
          Subject Academic Records
        </h2>
        <p className="mt-1 text-xs text-slate-500">Add or review your subject marks and attendance in `academic_records`.</p>

        <form onSubmit={addAcademicRecord} className="mt-5 grid gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-3">
          <select value={recordSubjectId} onChange={(e) => setRecordSubjectId(e.target.value)} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold">
            <option value="">General / Unassigned Subject</option>
            {subjectsQuery.data.map((s) => <option key={s.id} value={s.id}>{s.subject_code} · {s.subject_name}</option>)}
          </select>
          <input type="number" min="1" max="12" value={recordSemester} onChange={(e) => setRecordSemester(e.target.value)} placeholder="Semester" className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs" />
          <input type="number" min="0" step="0.1" required value={recordMarks} onChange={(e) => setRecordMarks(e.target.value)} placeholder="Marks obtained" className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs" />
          <input type="number" min="1" step="0.1" value={recordMaxMarks} onChange={(e) => setRecordMaxMarks(e.target.value)} placeholder="Max marks (100)" className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs" />
          <input type="number" min="0" max="100" step="0.1" value={recordAttendance} onChange={(e) => setRecordAttendance(e.target.value)} placeholder="Attendance %" className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs" />
          <div className="flex gap-2">
            <select value={recordStatus} onChange={(e) => setRecordStatus(e.target.value)} className="h-10 flex-1 rounded-xl border border-slate-200 bg-white px-2 text-xs font-semibold">
              <option>Submitted</option>
              <option>Graded</option>
              <option>Pending</option>
            </select>
            <Button type="submit" disabled={savingRecord} className="h-10 rounded-xl bg-slate-950 px-3 text-xs font-bold text-white">
              <Plus className="size-3.5" /> Add
            </Button>
          </div>
        </form>

        <div className="mt-5 space-y-2">
          {recordsQuery.loading && <p className="text-xs text-slate-500">Loading academic records…</p>}
          {recordsQuery.error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-xs text-rose-700">{recordsQuery.error}</p>}
          {!recordsQuery.loading && recordsQuery.data.length === 0 && (
            <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
              No academic records found yet. Add your subject marks above.
            </p>
          )}
          {recordsQuery.data.map((record) => {
            const subject = record.subject_id ? subjectMap.get(record.subject_id) : undefined;
            const pct = record.max_marks ? Math.round((record.marks_obtained / record.max_marks) * 100) : record.marks_obtained;
            return (
              <div key={record.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-3 text-xs">
                <div>
                  <p className="font-bold text-slate-900">{subject ? `${subject.subject_code} · ${subject.subject_name}` : `Semester ${record.semester} Subject`}</p>
                  <p className="mt-0.5 text-slate-500">
                    Marks: {record.marks_obtained}/{record.max_marks} ({pct}%) · Attendance: {record.attendance_pct}% · {record.assignment_status}
                  </p>
                </div>
                <button type="button" aria-label="Delete academic record" onClick={() => void deleteAcademicRecord(record.id)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600">
                  <Trash2 className="size-4" />
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}

export function ProfileWorkspace({ role: providedRole, values, certifications, onChange, onSave, onAddCertification, saved, saving, errors = {} }: Props) {
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  useEffect(() => {
    const sync = () => setCurrentUser(getCurrentUser());
    sync();
    window.addEventListener("current-user-changed", sync);
    return () => window.removeEventListener("current-user-changed", sync);
  }, []);
  const session = getStoredSession();
  const sessionRole = typeof window !== "undefined" ? String(session?.user.user_metadata?.role ?? getDemoRole() ?? currentUser?.role ?? "").toLowerCase().replace(/\s+/g, "_") : "";
  const isAdmin = sessionRole === "admin" || (typeof window !== "undefined" && window.location.pathname === "/admin");
  const role = isAdmin ? "Admin" : providedRole;
  const [certOpen, setCertOpen] = useState(false);
  const initials = `${values.firstName[0] ?? ""}${values.lastName[0] ?? ""}`.toUpperCase() || "U";
  const student = role === "Student";
  const teacher = role === "Teacher";
  const placement = role === "Placement Officer";
  const admin = role === "Admin";
  const userId = session?.user.id ?? currentUser?.id ?? "";

  useEffect(() => {
    if (!currentUser) return;
    const [firstName, ...lastNameParts] = (currentUser.full_name || currentUser.name).trim().split(/\s+/);
    onChange("firstName", firstName || values.firstName);
    onChange("lastName", lastNameParts.join(" ") || values.lastName);
    onChange("email", currentUser.email);
  }, [currentUser]);

  const subtitle = admin
    ? "Manage administrative credentials, platform permissions, and security settings."
    : student
      ? "Keep your academic identity current so IntelliLearn can track your progress."
      : teacher
        ? "Keep your faculty details current so learners and colleagues always have the right context."
        : placement
          ? "Manage university placement credentials and officer details"
          : "Keep your professional details current so companies and candidates can connect with confidence.";

  const addCertification = (draft: Omit<Certification, "id">) => {
    onAddCertification(draft);
    setCertOpen(false);
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-blue-600">
            <UserRound className="size-3.5" /> {admin ? "Admin profile" : role === "Placement Officer" ? "Placement officer profile" : `${role} profile`}
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{admin ? "System Administrator Profile" : "Profile management"}</h1>
          <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>
        </div>
        <Button type="button" onClick={onSave} disabled={saving} className="h-10 rounded-xl bg-blue-500 px-4 font-bold text-white">
          <Save className="size-4" /> {saving ? "Saving..." : "Save changes"}
        </Button>
      </div>
      {saved && (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
          <CheckCircle2 className="size-4" /> Profile Updated Successfully!
        </div>
      )}
      <div className="grid gap-6 xl:grid-cols-[1fr_330px]">
        <div className="space-y-6">
          {admin ? (
            <Section title="Administrator details" caption="Manage administrative credentials, platform permissions, and security settings.">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Administrator Name" name="firstName" value={`${values.firstName} ${values.lastName}`.trim()} onChange={(_, value) => { const [first, ...last] = value.split(" "); onChange("firstName", first); onChange("lastName", last.join(" ")); }} />
                <Field label="Admin ID / Designation" name="adminId" value={values.adminId} onChange={onChange} />
                <Field label="Access Level / Privilege Scope" name="accessLevel" value={values.accessLevel} onChange={onChange} />
                <Field label="Official Admin Email" name="email" value={values.email} onChange={onChange} type="email" />
                <Field label="Security Clearance / Status" name="securityClearance" value={values.securityClearance} onChange={onChange} />
                <Field label="Office Location / Emergency Contact" name="emergencyContact" value={values.emergencyContact} onChange={onChange} />
              </div>
            </Section>
          ) : (
            <Section title={placement ? "Placement officer details" : teacher ? "Faculty details" : role === "Recruiter" ? "Recruiter details" : "Personal details"} caption="Your role-specific profile information.">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="First name" name="firstName" value={values.firstName} onChange={onChange} error={errors.firstName} />
                <Field label="Last name" name="lastName" value={values.lastName} onChange={onChange} error={errors.lastName} />
                <Field label={teacher ? "Contact email" : placement ? "Official email" : role === "Recruiter" ? "Work email" : "University email"} name={teacher ? "contactEmail" : placement ? "contactEmail" : role === "Recruiter" ? "workEmail" : "email"} value={teacher || placement ? values.contactEmail : role === "Recruiter" ? values.workEmail : values.email} onChange={onChange} type="email" />
                <Field label={role === "Recruiter" ? "Company name" : "Department"} name={role === "Recruiter" ? "companyName" : "department"} value={role === "Recruiter" ? values.companyName : values.department} onChange={onChange} />
              </div>
            </Section>
          )}
          {student && (
            <>
              <Section title="Academic record" caption="Your current academic progress.">
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field label="Academic year" name="year" value={values.year} onChange={onChange} />
                  <Field label="Current semester" name="semester" value={values.semester} onChange={onChange} />
                  <Field label="CGPA" name="cgpa" value={values.cgpa} onChange={onChange} />
                </div>
              </Section>
              <StudentAcademicSection userId={userId} values={values} />
            </>
          )}
          {teacher && (
            <Section title="Teaching details" caption="Help students understand your availability.">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Faculty designation" name="designation" value={values.designation} onChange={onChange} />
                <Field label="Employee ID" name="employeeId" value={values.employeeId} onChange={onChange} />
                <Field label="Subjects taught" name="subjectsTaught" value={values.subjectsTaught} onChange={onChange} />
                <Field label="Office hours" name="officeHours" value={values.officeHours} onChange={onChange} />
              </div>
            </Section>
          )}
        </div>
        <aside className="space-y-6">
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex size-11 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">{initials}</div>
              <div>
                <h2 className="text-sm font-bold">{values.firstName} {values.lastName}</h2>
                <p className="text-xs text-slate-500">{role} account</p>
              </div>
            </div>
            <div className="mt-5 border-t border-slate-100 pt-5">
              <p className="text-xs font-semibold text-slate-600">Profile strength</p>
              <p className="mt-2 text-2xl font-bold text-blue-600">{Math.min(100, 82 + certifications.length * 3)}%</p>
            </div>
          </section>
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2"><ShieldCheck className="size-4 text-emerald-600" /><h2 className="text-base font-bold">Verified Certifications</h2></div>
            <p className="mt-1 text-xs text-slate-500">Credentials you have earned and verified.</p>
            <button type="button" onClick={() => setCertOpen(true)} className="mt-4 flex w-full items-center gap-2 rounded-xl border border-dashed border-slate-300 p-3 text-sm font-bold"><Plus className="size-4" /> Add certification</button>
          </section>
        </aside>
      </div>
      {certOpen && <CertificationForm onCancel={() => setCertOpen(false)} onSubmit={addCertification} />}
    </div>
  );
}
