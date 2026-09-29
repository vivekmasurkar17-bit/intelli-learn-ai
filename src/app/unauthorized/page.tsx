import Link from "next/link";
import { ArrowLeft, ShieldAlert } from "lucide-react";

export default function UnauthorizedPage() {
  return <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-10"><section className="w-full max-w-lg rounded-3xl border border-red-100 bg-white p-8 text-center shadow-xl shadow-slate-200/40"><div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-red-50 text-red-600"><ShieldAlert className="size-7" /></div><p className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-red-600">Access denied</p><h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-950">This workspace is not assigned to you.</h1><p className="mt-3 text-sm leading-6 text-slate-500">Your IntelliLearn account can only open the workspace granted by its Supabase profile role.</p><Link href="/" className="mt-7 inline-flex items-center gap-2 rounded-xl bg-blue-500 px-5 py-3 text-sm font-bold text-white hover:bg-blue-600"><ArrowLeft className="size-4" /> Return to my workspace</Link></section></main>;
}
