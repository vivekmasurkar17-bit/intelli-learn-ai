"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { useForm } from "react-hook-form";
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Eye, EyeOff, LockKeyhole, Mail, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { storeDemoRole, storeSession, supabaseRequest, supabaseResetPassword, supabaseSignIn, supabaseSignUp, type SupabaseSession } from "@/lib/supabase";
import { resetClientSession, setCurrentUser } from "@/lib/current-user";

type AuthMode = "login" | "register" | "forgot";
type AuthValues = { name: string; email: string; password: string; role: string; department: string };
type AuthStatus = "idle" | "loading" | "success" | "error";

const copy = {
  login: { eyebrow: "Welcome back", title: "Continue your learning journey.", description: "Sign in to pick up where you left off and keep your goals moving.", action: "Sign in", footer: "New to IntelliLearn?", link: "Create an account" },
  register: { eyebrow: "Start with intent", title: "Build a smarter path forward.", description: "Create your workspace and let personalized learning meet your career goals.", action: "Create account", footer: "Already have an account?", link: "Sign in" },
  forgot: { eyebrow: "Reset access", title: "Let’s get you back in.", description: "Enter your university email and we’ll send a secure reset link.", action: "Send reset link", footer: "Remembered your password?", link: "Sign in" },
};

const rolePath = (role: string | null | undefined) => {
  const normalized = role?.toLowerCase().replace(/\s+/g, "_");
  if (normalized === "teacher") return "/teacher";
  if (normalized === "recruiter") return "/recruiter";
  if (normalized === "placement_officer") return "/placement";
  if (normalized === "admin") return "/admin";
  return "/student";
};

export function AuthShell({ mode }: { mode: AuthMode }) {
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState<AuthStatus>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const { register, handleSubmit } = useForm<AuthValues>({ defaultValues: { role: "Student", department: "Computer Science & Engineering" } });
  const content = copy[mode];
  const target = mode === "login" ? "/auth/register" : "/auth/login";
  const demoEnabled = process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_ENABLE_DEMO_AUTH === "true";

  const loginAsDemo = (role: string) => {
    storeDemoRole(role);
    window.location.href = rolePath(role);
  };

  const onSubmit = async (values: AuthValues) => {
    setStatus("loading");
    setErrorMessage("");
    try {
      if (mode === "forgot") {
        await supabaseResetPassword(values.email);
        setStatus("success");
        return;
      }
      if (mode === "register") {
        try {
          const response = await supabaseSignUp({ email: values.email, password: values.password, fullName: values.name, role: values.role, department: values.department });
          if (response.session) storeSession(response.session);
          if (response.session || response.user) {
            await supabaseRequest("users", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ name: values.name.trim() || values.email.split("@")[0], full_name: values.name.trim() || values.email.split("@")[0], email: values.email, role: values.role.toLowerCase().replace(/\\s+/g, "_"), department: values.department, password: values.password, status: "Active" }) });
          }
        } catch {
          await supabaseRequest("users", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ name: values.name.trim() || values.email.split("@")[0], full_name: values.name.trim() || values.email.split("@")[0], email: values.email, role: values.role.toLowerCase().replace(/\\s+/g, "_"), department: values.department, password: values.password, status: "Active" }) });
        }
        const createdUser = { name: values.name, email: values.email, role: values.role, department: values.department, password: values.password };
        window.localStorage.setItem("intellilearn-current-user", JSON.stringify(createdUser));
        window.localStorage.setItem("intellilearn-local-user", JSON.stringify(createdUser));
        storeDemoRole(values.role);
        toast.success("Account created successfully!");
        window.location.href = `${rolePath(values.role)}#${values.role.toLowerCase() === "admin" ? "admin-users" : "overview"}`;
        return;
      }
      let databaseChecked = false;
      try {
        const records = await supabaseRequest<Array<{ id: string; name: string; full_name?: string; email: string; password?: string; role: string | null; department: string | null; avatar_url?: string | null }>>(`users?email=eq.${encodeURIComponent(values.email)}&select=id,name,full_name,email,password,role,department,avatar_url&limit=1`);
        databaseChecked = true;
        const user = records.find((record) => record.email.toLowerCase() === values.email.trim().toLowerCase());
        if (!user || user.password !== values.password) throw new Error("Invalid email or password");
        resetClientSession();
        setCurrentUser({ id: user.id, name: user.name || user.full_name || user.email, full_name: user.full_name, email: user.email, role: user.role ?? "Student", department: user.department ?? "", avatar_url: user.avatar_url ?? null });
        storeDemoRole(user.role ?? "Student");
        toast.success("Signed in successfully");
        window.location.href = `${rolePath(user.role)}#${String(user.role).toLowerCase().replace(/\s+/g, "_") === "admin" ? "admin-users" : "overview"}`;
        return;
      } catch (databaseError) {
        if (databaseChecked) throw databaseError;
      }
      const localUser = (() => { try { return JSON.parse(window.localStorage.getItem("intellilearn-local-user") ?? "null") as { name: string; email: string; role: string; department?: string; password?: string } | null; } catch { return null; } })();
      if (localUser && localUser.email.toLowerCase() === values.email.trim().toLowerCase() && localUser.password === values.password) {
        resetClientSession();
        setCurrentUser(localUser);
        storeDemoRole(localUser.role);
        window.location.href = `${rolePath(localUser.role)}#${localUser.role.toLowerCase() === "admin" ? "admin-users" : "overview"}`;
        return;
      }
      const response = await supabaseSignIn({ email: values.email, password: values.password });
      const session = response.session ?? (response.access_token && response.refresh_token ? response as SupabaseSession : null);
      if (session) {
        storeSession(session);
        let activeRole = String(session.user.user_metadata?.role ?? "student");
        try { const profiles = await supabaseRequest<{ role: string | null }[]>(`profiles?id=eq.${encodeURIComponent(session.user.id)}&select=role`, {}, session.access_token); activeRole = profiles[0]?.role ?? activeRole; } catch { /* metadata fallback */ }
        window.location.href = `${rolePath(activeRole)}#${activeRole.toLowerCase() === "admin" ? "admin-users" : "overview"}`;
        return;
      }
      setStatus("success");
    } catch (error) {
      if (mode === "register") {
        const localUser = { name: values.name, email: values.email, role: values.role, department: values.department, password: values.password };
        storeDemoRole(values.role);
        window.localStorage.setItem("intellilearn-local-user", JSON.stringify(localUser));
        window.localStorage.setItem("intellilearn-current-user", JSON.stringify(localUser));
        toast.success("Account created successfully!");
        window.location.href = `${rolePath(values.role)}#${values.role.toLowerCase() === "admin" ? "admin-users" : "overview"}`;
        return;
      }
      setStatus("error");
      setErrorMessage(error instanceof Error ? error.message : "We could not complete that request.");
    }
  };

  return <main className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-[1.02fr_0.98fr]"><section className="relative hidden overflow-hidden bg-slate-950 p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14"><div className="absolute right-[-100px] top-[-120px] size-[430px] rounded-full border-[70px] border-blue-500/10" /><div className="relative"><Link href="/" className="inline-flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-xl bg-blue-500"><BookOpen className="size-5" /></span><span className="text-sm font-bold">IntelliLearn<span className="text-blue-400"> AI</span></span></Link></div><div className="relative max-w-lg"><p className="mb-5 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-blue-300"><Sparkles className="size-4" /> Built for the next version of you</p><h1 className="text-4xl font-bold leading-[1.08] tracking-tight xl:text-6xl">Your potential is bigger than a grade.</h1><p className="mt-6 max-w-md text-sm leading-7 text-slate-400">IntelliLearn brings academics, skills, and opportunity into one focused space.</p></div><p className="relative text-xs text-slate-600">© 2025 IntelliLearn AI · Learn with intent</p></section><section className="flex min-h-screen flex-col justify-between px-5 py-7 sm:px-10 lg:px-16 lg:py-12"><div className="flex justify-end"><Link href="/" className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500"><ArrowLeft className="size-3.5" /> Back to home</Link></div><div className="mx-auto w-full max-w-[440px] py-12"><div className="mb-8"><p className="mb-3 text-xs font-bold uppercase tracking-[0.17em] text-blue-600">{content.eyebrow}</p><h2 className="text-3xl font-bold tracking-tight text-slate-950">{content.title}</h2><p className="mt-3 text-sm leading-6 text-slate-500">{content.description}</p></div>{status === "success" ? <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6"><div className="flex size-11 items-center justify-center rounded-full bg-emerald-100 text-emerald-600"><CheckCircle2 className="size-6" /></div><h3 className="mt-5 text-lg font-bold text-slate-900">{mode === "forgot" ? "Check your inbox" : "Account created"}</h3><p className="mt-2 text-sm leading-6 text-slate-600">Your request was completed successfully.</p><Link href={mode === "register" ? "/student" : "/auth/login"} className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-emerald-700">Continue <ArrowRight className="size-4" /></Link></div> : <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">{mode === "register" && <><label className="block"><span className="mb-2 block text-xs font-bold text-slate-600">Full name</span><input {...register("name", { required: true })} placeholder="Aarav Sharma" className="h-12 w-full rounded-xl border border-slate-200 px-4 text-sm outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-50" /></label><label className="block"><span className="mb-2 block text-xs font-bold text-slate-600">Department</span><input {...register("department", { required: true })} placeholder="Computer Science & Engineering" className="h-12 w-full rounded-xl border border-slate-200 px-4 text-sm outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-50" /></label><label className="block"><span className="mb-2 block text-xs font-bold text-slate-600">I am a</span><select {...register("role")} className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-50"><option value="Student">Student</option><option value="Teacher">Teacher</option><option value="Placement Officer">Placement Officer</option><option value="Recruiter">Recruiter</option><option value="Admin">Admin</option></select></label></>}<label className="block"><span className="mb-2 block text-xs font-bold text-slate-600">Email</span><div className="relative"><Mail className="absolute left-3.5 top-3.5 size-4 text-slate-400" /><input {...register("email", { required: true })} type="email" placeholder="you@university.edu" className="h-12 w-full rounded-xl border border-slate-200 pl-10 pr-4 text-sm outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-50" /></div></label>{mode !== "forgot" && <label className="block"><span className="mb-2 block text-xs font-bold text-slate-600">Password</span><div className="relative"><LockKeyhole className="absolute left-3.5 top-3.5 size-4 text-slate-400" /><input {...register("password", { required: true, minLength: 6 })} type={showPassword ? "text" : "password"} placeholder="At least 6 characters" className="h-12 w-full rounded-xl border border-slate-200 pl-10 pr-11 text-sm outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-50" /><button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3.5 top-3 rounded p-1 text-slate-400">{showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button></div></label>}{status === "error" && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{errorMessage}</div>}<Button type="submit" disabled={status === "loading"} className="h-12 w-full rounded-xl bg-blue-500 text-sm font-bold text-white hover:bg-blue-600">{status === "loading" ? "Connecting..." : content.action}<ArrowRight className="size-4" /></Button></form>}{mode === "login" && demoEnabled && <div className="mt-8 rounded-2xl border border-dashed border-blue-200 bg-blue-50/60 p-4"><p className="text-sm font-bold text-slate-800">Development demo mode</p><p className="mt-1 text-xs text-slate-500">Use a simulated role to preview its workspace.</p><div className="mt-4 grid gap-2 sm:grid-cols-2"><button type="button" onClick={() => loginAsDemo("student")} className="rounded-xl border border-blue-200 bg-white px-3 py-2.5 text-xs font-bold text-blue-700">Login as Student</button><button type="button" onClick={() => loginAsDemo("teacher")} className="rounded-xl border border-blue-200 bg-white px-3 py-2.5 text-xs font-bold text-blue-700">Login as Teacher</button><button type="button" onClick={() => loginAsDemo("placement_officer")} className="rounded-xl border border-blue-200 bg-white px-3 py-2.5 text-xs font-bold text-blue-700">Login as Placement Officer</button><button type="button" onClick={() => loginAsDemo("recruiter")} className="rounded-xl border border-blue-200 bg-white px-3 py-2.5 text-xs font-bold text-blue-700">Login as Recruiter</button><button type="button" onClick={() => loginAsDemo("admin")} className="rounded-xl border border-blue-200 bg-white px-3 py-2.5 text-xs font-bold text-blue-700">Login as Admin</button></div></div>}<p className="mt-8 text-center text-sm text-slate-500">{content.footer} <Link href={target} className="font-bold text-blue-600">{content.link}</Link></p></div><p className="text-center text-xs text-slate-400">Secure workspace · Supabase Auth</p></section></main>;
}
