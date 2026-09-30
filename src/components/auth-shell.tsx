"use client";

import { useState, type FormEvent, type MouseEvent } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowRight, BookOpen, Eye, EyeOff, LockKeyhole, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { storeDemoRole, supabaseRequest, supabaseResetPassword, supabaseSignUp } from "@/lib/supabase";
import { resetClientSession, setCurrentUser } from "@/lib/current-user";

type AuthMode = "login" | "register" | "forgot";
type Values = { name: string; email: string; password: string; role: string; department: string };

const rolePath = (role: string) => {
  const r = role.toLowerCase().replace(/\s+/g, "_");
  return r === "admin" ? "/admin#admin-users" : r === "teacher" ? "/teacher#overview" : r === "recruiter" ? "/recruiter#overview" : r === "placement_officer" ? "/placement#overview" : "/student#overview";
};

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
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"><div className="flex justify-between"><div><p className="text-xs font-bold uppercase tracking-wider text-blue-600">Account recovery</p><h2 className="mt-2 text-xl font-bold">Forgot password?</h2></div><button type="button" onClick={onClose}><X className="size-5 text-slate-400" /></button></div>{!verified ? <div className="mt-6 space-y-4"><label className="block"><span className="mb-2 block text-xs font-bold text-slate-600">Enter your registered email address</span><input type="email" value={email} onChange={e => setEmail(e.target.value)} className="h-11 w-full rounded-xl border px-3 text-sm" /></label><Button type="button" onClick={verify} disabled={busy} className="w-full rounded-xl bg-blue-500 text-white">{busy ? "Verifying..." : "Verify Email"}</Button></div> : <form onSubmit={reset} className="mt-6 space-y-4"><label className="block"><span className="mb-2 block text-xs font-bold text-slate-600">New Password</span><input type="password" minLength={6} value={newPassword} onChange={e => setNewPassword(e.target.value)} className="h-11 w-full rounded-xl border px-3 text-sm" /></label><label className="block"><span className="mb-2 block text-xs font-bold text-slate-600">Confirm New Password</span><input type="password" value={confirm} onChange={e => setConfirm(e.target.value)} className="h-11 w-full rounded-xl border px-3 text-sm" /></label><Button disabled={busy} className="w-full rounded-xl bg-blue-500 text-white">{busy ? "Resetting..." : "Reset Password"}</Button></form>}</div></div>;
}

export function AuthShell({ mode }: { mode: AuthMode }) {
  const [show, setShow] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [error, setError] = useState("");
  const [values, setValues] = useState<Values>({ name: "", email: "", password: "", role: "Student", department: "Computer Science & Engineering" });
  const update = (key: keyof Values) => (value: string) => setValues(v => ({ ...v, [key]: value }));
  const togglePassword = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setShow(value => !value);
  };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      if (mode === "forgot") { await supabaseResetPassword(values.email); toast.success("Check your inbox for a reset link"); return; }
      if (mode === "register") { const name = values.name.trim() || values.email.split("@")[0]; try { await supabaseSignUp({ email: values.email, password: values.password, fullName: name, role: values.role, department: values.department }); } catch {} await supabaseRequest("users", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ name, full_name: name, email: values.email, role: values.role.toLowerCase().replace(/\s+/g, "_"), department: values.department, password: values.password, status: "Active" }) }); const user = { name, full_name: name, email: values.email, role: values.role, department: values.department, password: values.password }; resetClientSession(); setCurrentUser(user); storeDemoRole(values.role); window.location.href = rolePath(values.role); return; }
      const rows = await supabaseRequest<Array<{ id: string; name?: string; full_name?: string; email: string; password?: string; role: string | null; department: string | null; avatar_url?: string | null }>>(`users?email=eq.${encodeURIComponent(values.email)}&select=id,name,full_name,email,password,role,department,avatar_url&limit=1`);
      const user = rows.find(row => row.email.toLowerCase() === values.email.trim().toLowerCase());
      if (!user || user.password !== values.password) throw new Error("Invalid email or password");
      resetClientSession(); setCurrentUser({ id: user.id, name: user.full_name || user.name || user.email.split("@")[0], full_name: user.full_name, email: user.email, role: user.role || "Student", department: user.department || "", avatar_url: user.avatar_url }); storeDemoRole(user.role || "Student"); toast.success("Signed in successfully"); window.location.href = rolePath(user.role || "Student");
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to complete request"); }
  };
  return <main className="min-h-screen bg-slate-50"><section className="mx-auto flex min-h-screen w-full max-w-xl flex-col justify-center px-5 py-10"><Link href="/auth/login" className="mb-10 flex items-center gap-2 text-lg font-bold"><span className="flex size-9 items-center justify-center rounded-xl bg-blue-500 text-white"><BookOpen className="size-5" /></span> IntelliLearn<span className="text-blue-500"> AI</span></Link><div className="mb-8"><p className="text-xs font-bold uppercase tracking-widest text-blue-600">{mode === "login" ? "Welcome" : mode === "register" ? "Start with intent" : "Reset access"}</p><h1 className="mt-3 text-3xl font-bold">{mode === "login" ? "Continue your learning journey." : mode === "register" ? "Build a smarter path forward." : "Let’s get you back in."}</h1></div><form onSubmit={submit} className="space-y-4">{mode === "register" && <><label className="block"><span className="mb-2 block text-xs font-bold">Full name</span><input value={values.name} onChange={e => update("name")(e.target.value)} className="h-12 w-full rounded-xl border px-4" /></label><label className="block"><span className="mb-2 block text-xs font-bold">Department</span><input value={values.department} onChange={e => update("department")(e.target.value)} className="h-12 w-full rounded-xl border px-4" /></label><label className="block"><span className="mb-2 block text-xs font-bold">Role</span><select value={values.role} onChange={e => update("role")(e.target.value)} className="h-12 w-full rounded-xl border px-4"><option>Student</option><option>Teacher</option><option>Placement Officer</option><option>Recruiter</option><option>Admin</option></select></label></>}<label className="block"><span className="mb-2 block text-xs font-bold">Email</span><input type="email" value={values.email} onChange={e => update("email")(e.target.value)} required className="h-12 w-full rounded-xl border px-4" /></label>{mode !== "forgot" && <div><div className="mb-2 flex items-center justify-between text-xs font-bold"><span>Password</span>{mode === "login" && <button type="button" onClick={() => setForgot(true)} className="text-blue-600">Forgot password?</button>}</div><label className="relative block"><LockKeyhole className="absolute left-3 top-3.5 size-4 text-slate-400" /><input type={show ? "text" : "password"} value={values.password} onChange={e => update("password")(e.target.value)} required minLength={6} className="h-12 w-full rounded-xl border pl-10 pr-10" /><button type="button" onClick={togglePassword} className="absolute right-3 top-3.5">{show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button></label></div>}{error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}<Button className="h-12 w-full rounded-xl bg-blue-500 text-white">{mode === "register" ? "Create account" : mode === "forgot" ? "Send reset link" : "Sign in"}<ArrowRight className="size-4" /></Button></form>{forgot && <PasswordModal onClose={() => setForgot(false)} />}</section></main>;
}
