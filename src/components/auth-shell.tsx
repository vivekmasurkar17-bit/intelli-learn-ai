"use client";

import { useState, type FormEvent, type MouseEvent } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowRight, BarChart3, BookOpen, BrainCircuit, Check, Eye, EyeOff, LockKeyhole, Mail, Sparkles, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { storeDemoRole, storeSession, supabaseRequest, supabaseResetPassword, supabaseSignIn, supabaseSignUp } from "@/lib/supabase";
import { getRoleHomePath, normalizeRole, resetClientSession, setCurrentUser, toDisplayRole } from "@/lib/current-user";

type AuthMode = "login" | "register" | "forgot";
type Values = { name: string; email: string; password: string; role: string; department: string };

const rolePath = (role: string) => getRoleHomePath(role, "#overview");

function PasswordModal({ onClose }: { onClose: () => void }) {
  const [email, setEmail] = useState("");
  const [verified, setVerified] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const verify = async () => {
    setBusy(true);
    try {
      const rows = await supabaseRequest<{ email: string }[]>(`users?email=eq.${encodeURIComponent(email.trim())}&select=email&limit=1`);
      if (!rows.some((row) => row.email.toLowerCase() === email.trim().toLowerCase())) throw new Error("No account found for that email.");
      setVerified(true);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to verify email");
    } finally {
      setBusy(false);
    }
  };
  const reset = async (event: FormEvent) => {
    event.preventDefault();
    if (newPassword.length < 6) return toast.error("New password must be at least 6 characters");
    if (newPassword !== confirm) return toast.error("Passwords do not match");
    setBusy(true);
    try {
      await supabaseRequest(`users?email=eq.${encodeURIComponent(email.trim())}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ password: newPassword }) });
      const local = JSON.parse(window.localStorage.getItem("intellilearn-local-user") || "null");
      if (local?.email?.toLowerCase() === email.trim().toLowerCase()) window.localStorage.setItem("intellilearn-local-user", JSON.stringify({ ...local, password: newPassword }));
      toast.success("Password successfully reset! You can now sign in with your new password.");
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to reset password");
    } finally {
      setBusy(false);
    }
  };
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"><div className="w-full max-w-md rounded-[2rem] bg-white p-6 shadow-2xl"><div className="flex justify-between"><div><p className="text-xs font-bold uppercase tracking-wider text-indigo-600">Account recovery</p><h2 className="mt-2 text-xl font-bold text-slate-950">Forgot password?</h2></div><button type="button" onClick={onClose} className="rounded-full p-2 transition hover:bg-slate-100"><X className="size-5 text-slate-400" /></button></div>{!verified ? <div className="mt-6 space-y-4"><label className="block"><span className="mb-2 block text-xs font-bold text-slate-600">Enter your registered email address</span><input type="email" value={email} onChange={e => setEmail(e.target.value)} className="h-11 w-full rounded-xl border px-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10" /></label><Button type="button" onClick={verify} disabled={busy} className="w-full rounded-xl bg-indigo-600 text-white hover:bg-indigo-700">{busy ? "Verifying..." : "Verify Email"}</Button></div> : <form onSubmit={reset} className="mt-6 space-y-4"><label className="block"><span className="mb-2 block text-xs font-bold text-slate-600">New Password</span><input type="password" minLength={6} value={newPassword} onChange={e => setNewPassword(e.target.value)} className="h-11 w-full rounded-xl border px-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10" /></label><label className="block"><span className="mb-2 block text-xs font-bold text-slate-600">Confirm New Password</span><input type="password" value={confirm} onChange={e => setConfirm(e.target.value)} className="h-11 w-full rounded-xl border px-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10" /></label><Button disabled={busy} className="w-full rounded-xl bg-indigo-600 text-white hover:bg-indigo-700">{busy ? "Resetting..." : "Reset Password"}</Button></form>}</div></div>;
}

function BrandPanel() {
  return <aside className="relative hidden min-h-[680px] overflow-hidden rounded-[2.25rem] bg-gradient-to-br from-[#171044] via-[#332181] to-[#6d3bd2] p-8 text-white shadow-2xl shadow-indigo-950/20 lg:flex lg:flex-col lg:justify-between lg:p-12">
    <div className="absolute -right-24 -top-24 size-80 rounded-full bg-fuchsia-400/20 blur-3xl" />
    <div className="absolute -bottom-24 -left-20 size-72 rounded-full bg-cyan-300/15 blur-3xl" />
    <div className="relative z-10"><div className="flex items-center gap-3 text-lg font-bold"><span className="flex size-10 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20 backdrop-blur"><BookOpen className="size-5" /></span> IntelliLearn <span className="text-violet-200">AI</span></div><div className="mt-20 max-w-lg"><div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-violet-100 shadow-lg shadow-violet-950/10 backdrop-blur"><Sparkles className="size-3.5 text-amber-300" /> The future of focused learning</div><h2 className="text-4xl font-bold leading-[1.08] tracking-tight xl:text-6xl">Turn ambition into <span className="text-violet-200">momentum.</span></h2><p className="mt-6 max-w-md text-base leading-7 text-indigo-100/80">One intelligent workspace for every step of your learning and career journey.</p></div></div>
    <div className="relative z-10 grid gap-3 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3"><div className="auth-float rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-xl transition hover:-translate-y-1 hover:bg-white/15"><Users className="mb-5 size-5 text-cyan-200" /><p className="text-lg font-bold">5</p><p className="text-xs text-indigo-100/70">Role workspaces</p></div><div className="auth-float [animation-delay:1s] rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-xl transition hover:-translate-y-1 hover:bg-white/15"><BarChart3 className="mb-5 size-5 text-fuchsia-200" /><p className="text-lg font-bold">Live</p><p className="text-xs text-indigo-100/70">Real-time analytics</p></div><div className="auth-float [animation-delay:2s] rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-xl transition hover:-translate-y-1 hover:bg-white/15"><BrainCircuit className="mb-5 size-5 text-amber-200" /><p className="text-lg font-bold">AI</p><p className="text-xs text-indigo-100/70">Learning assistant</p></div></div>
  </aside>;
}

export function AuthShell({ mode }: { mode: AuthMode }) {
  const [show, setShow] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [error, setError] = useState("");
  const [values, setValues] = useState<Values>({ name: "", email: "", password: "", role: "Student", department: "Computer Science & Engineering" });
  const update = (key: keyof Values) => (value: string) => setValues(v => ({ ...v, [key]: value }));
  const togglePassword = (event: MouseEvent<HTMLButtonElement>) => { event.preventDefault(); event.stopPropagation(); setShow(value => !value); };
  const demoEnabled = process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_ENABLE_DEMO_AUTH === "true";
  const loginAsDemo = (role: "student" | "teacher" | "placement_officer" | "recruiter" | "admin") => {
    const canonical = normalizeRole(role);
    const display = toDisplayRole(canonical);
    resetClientSession();
    setCurrentUser({ name: `Demo ${display}`, email: `${canonical}@intellilearn.demo`, role: canonical, department: "Computer Science & Engineering" });
    storeDemoRole(canonical);
    toast.success(`Signed in as Demo ${display}`);
    window.location.href = getRoleHomePath(canonical, "#overview");
  };
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setError("");
    try {
      if (mode === "forgot") {
        await supabaseResetPassword(values.email.trim());
        toast.success("Check your inbox for a password reset link.");
        return;
      }
      if (mode === "register") {
        const fullName = values.name.trim() || values.email.split("@")[0];
        const email = values.email.trim().toLowerCase();
        const password = values.password;
        const canonicalRole = normalizeRole(values.role);
        const department = values.department;
        const authResult = await supabaseSignUp({ email, password, fullName, role: canonicalRole, department });
        const userId = authResult.user?.id;
        const token = authResult.session?.access_token;
        try {
          await supabaseRequest(
            "users?on_conflict=email",
            {
              method: "POST",
              headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
              body: JSON.stringify({
                ...(userId ? { id: userId } : {}),
                name: fullName,
                full_name: fullName,
                email,
                role: canonicalRole,
                department,
                status: "Active",
              }),
            },
            token,
          );
        } catch {
          // If email confirmation is pending and no session token is issued yet, the auth.users trigger creates the row.
        }
        toast.success("Account created successfully! Please sign in.");
        window.location.href = "/auth/login";
        return;
      }

      const email = values.email.trim().toLowerCase();
      const authResponse = await supabaseSignIn({ email, password: values.password });
      const activeSession = authResponse.session ?? (authResponse.access_token ? {
        access_token: authResponse.access_token,
        refresh_token: authResponse.refresh_token ?? "",
        expires_in: authResponse.expires_in,
        expires_at: authResponse.expires_at,
        user: authResponse.user,
      } : null);

      if (!activeSession) {
        throw new Error("Invalid email or password.");
      }

      resetClientSession();
      storeSession(activeSession);

      let resolvedRole = normalizeRole(activeSession.user.user_metadata?.role);
      let resolvedName = String(activeSession.user.user_metadata?.full_name ?? activeSession.user.user_metadata?.name ?? email.split("@")[0]);
      let resolvedDept = String(activeSession.user.user_metadata?.department ?? "");

      try {
        const rows = await supabaseRequest<Array<{ id: string; name?: string; full_name?: string; email: string; role?: string | null; department?: string | null }>>(
          `users?id=eq.${encodeURIComponent(activeSession.user.id)}&select=id,name,full_name,email,role,department&limit=1`,
          {},
          activeSession.access_token,
        );
        if (rows[0]) {
          resolvedRole = normalizeRole(rows[0].role ?? resolvedRole);
          resolvedName = rows[0].full_name || rows[0].name || resolvedName;
          resolvedDept = rows[0].department ?? resolvedDept;
        }
      } catch {
        // Fall back to JWT user_metadata role if public.users is not readable yet.
      }

      setCurrentUser({
        id: activeSession.user.id,
        name: resolvedName,
        full_name: resolvedName,
        email: activeSession.user.email ?? email,
        role: resolvedRole,
        department: resolvedDept,
      });
      toast.success("Signed in successfully");
      window.location.href = rolePath(resolvedRole);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to complete request";
      setError(message);
      toast.error(message);
    }
  };
  const form = <div className="w-full max-w-lg animate-in fade-in slide-in-from-bottom-3 duration-700"><div className="mb-9"><Link href="/auth/login" className="mb-10 inline-flex items-center gap-2 text-lg font-bold tracking-tight text-slate-950 lg:hidden"><span className="flex size-9 items-center justify-center rounded-xl bg-indigo-600 text-white"><BookOpen className="size-5" /></span> IntelliLearn <span className="text-indigo-600">AI</span></Link><p className="text-xs font-bold uppercase tracking-[0.24em] text-indigo-600">{mode === "login" ? "Welcome" : mode === "register" ? "Start with intent" : "Reset access"}</p><h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">{mode === "login" ? "Continue your learning journey." : mode === "register" ? "Build a smarter path forward." : "Let’s get you back in."}</h1><p className="mt-3 text-sm leading-6 text-slate-500">{mode === "login" ? "Sign in to pick up right where you left off." : "Your next breakthrough starts here."}</p></div><form onSubmit={submit} className="rounded-[2rem] border border-slate-200/80 bg-white p-6 shadow-[0_24px_70px_-30px_rgba(30,41,59,0.35)] sm:p-8"><div className="space-y-5">{mode === "register" && <><label className="block animate-in fade-in slide-in-from-bottom-2 duration-500"><span className="mb-2 block text-xs font-bold text-slate-700">Full name</span><input value={values.name} onChange={e => update("name")(e.target.value)} className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-4 outline-none transition duration-200 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10" /></label><label className="block animate-in fade-in slide-in-from-bottom-2 duration-500"><span className="mb-2 block text-xs font-bold text-slate-700">Department</span><input value={values.department} onChange={e => update("department")(e.target.value)} className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-4 outline-none transition duration-200 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10" /></label><label className="block animate-in fade-in slide-in-from-bottom-2 duration-500"><span className="mb-2 block text-xs font-bold text-slate-700">Role</span><select value={values.role} onChange={e => update("role")(e.target.value)} className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-4 outline-none transition duration-200 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"><option>Student</option><option>Teacher</option><option>Placement Officer</option><option>Recruiter</option><option>Admin</option></select></label></>}<label className="block animate-in fade-in slide-in-from-bottom-2 duration-500"><span className="mb-2 block text-xs font-bold text-slate-700">Email address</span><span className="relative block"><Mail className="pointer-events-none absolute left-4 top-3.5 size-4 text-slate-400 transition-colors peer-focus:text-indigo-600" /><input type="email" value={values.email} onChange={e => update("email")(e.target.value)} required placeholder="you@example.com" className="peer h-12 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-11 pr-4 text-sm outline-none transition duration-200 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10" /></span></label>{mode !== "forgot" && <div className="animate-in fade-in slide-in-from-bottom-2 duration-500"><div className="mb-2 flex items-center justify-between"><span className="text-xs font-bold text-slate-700">Password</span>{mode === "login" && <button type="button" onClick={() => setForgot(true)} className="text-xs font-bold text-indigo-600 transition hover:text-indigo-800">Forgot password?</button>}</div><label className="relative block"><LockKeyhole className="pointer-events-none absolute left-4 top-3.5 size-4 text-slate-400" /><input type={show ? "text" : "password"} value={values.password} onChange={e => update("password")(e.target.value)} required minLength={6} placeholder="Enter your password" className="peer h-12 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-11 pr-11 text-sm outline-none transition duration-200 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10" /><button type="button" onClick={togglePassword} aria-label={show ? "Hide password" : "Show password"} className="absolute right-3 top-2.5 rounded-lg p-2 text-slate-400 transition hover:bg-indigo-50 hover:text-indigo-600">{show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button></label></div>}{error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}<Button className="group h-12 w-full rounded-xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/20 transition duration-200 hover:-translate-y-0.5 hover:bg-indigo-700 hover:shadow-xl hover:shadow-indigo-600/25">{mode === "register" ? "Create account" : mode === "forgot" ? "Send reset link" : "Sign in"}<ArrowRight className="size-4 transition-transform group-hover:translate-x-1" /></Button></div></form>      {mode === "login" && demoEnabled && (
        <div className="mt-5 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-slate-800">Development demo mode</p>
              <p className="mt-1 text-xs leading-5 text-slate-500">Use a simulated persona for local testing.</p>
            </div>
            <span className="rounded-full bg-indigo-100 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-indigo-700">Dev only</span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            <button type="button" onClick={() => loginAsDemo("student")} className="rounded-xl border border-indigo-200 bg-white px-2.5 py-2.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100">Student</button>
            <button type="button" onClick={() => loginAsDemo("teacher")} className="rounded-xl border border-indigo-200 bg-white px-2.5 py-2.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100">Teacher</button>
            <button type="button" onClick={() => loginAsDemo("placement_officer")} className="rounded-xl border border-indigo-200 bg-white px-2.5 py-2.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100">Placement</button>
            <button type="button" onClick={() => loginAsDemo("recruiter")} className="rounded-xl border border-indigo-200 bg-white px-2.5 py-2.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100">Recruiter</button>
            <button type="button" onClick={() => loginAsDemo("admin")} className="rounded-xl border border-indigo-200 bg-white px-2.5 py-2.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100">Admin</button>
          </div>
        </div>
      )}{mode === "login" && <p className="mt-5 text-center text-sm text-slate-500">New to IntelliLearn? <Link href="/auth/register" className="font-bold text-indigo-600 transition hover:text-indigo-800">Create an account</Link></p>}<div className="mt-5 flex items-center justify-center gap-2 text-xs text-slate-400"><Check className="size-3.5 text-emerald-500" /> Secure access to your personalized workspace</div></div>;
  return mode === "login" ? <main className="min-h-screen bg-[#f7f8fc] px-4 py-4 sm:px-6 lg:px-8 lg:py-8"><div className="mx-auto grid min-h-[calc(100vh-2rem)] max-w-[1500px] items-center gap-8 lg:grid-cols-[1.08fr_.92fr] lg:gap-12"><BrandPanel /><section className="flex justify-center py-8 lg:py-12">{form}</section></div>{forgot && <PasswordModal onClose={() => setForgot(false)} />}</main> : <main className="min-h-screen bg-slate-50"><section className="mx-auto flex min-h-screen w-full max-w-xl flex-col justify-center px-5 py-10">{form}{forgot && <PasswordModal onClose={() => setForgot(false)} />}</section></main>;
}
