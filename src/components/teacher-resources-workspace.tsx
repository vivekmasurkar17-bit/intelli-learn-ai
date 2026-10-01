"use client";

import { useRef, useState, type DragEvent, type FormEvent } from "react";
import { FileText, Link2, Plus, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getAssignedTeacherSubject } from "@/components/teacher-analytics-dashboard";
import { getCurrentUser } from "@/lib/current-user";
import { getStoredSession, hasSupabaseConfig, supabaseConfig, supabaseRequest } from "@/lib/supabase";

export function TeacherResourcesWorkspace() {
  const [files, setFiles] = useState<Array<{ name: string; url: string }>>([]);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const user = getCurrentUser();
  const assignedSubject = getAssignedTeacherSubject();
  const upload = async (list: FileList | File[]) => {
    if (!hasSupabaseConfig) return toast.error("Supabase is not configured.");
    setBusy(true);
    try {
      const uploaded: Array<{ name: string; url: string }> = [];
      for (const file of Array.from(list)) {
        if (!/\.(pdf|pptx?|docx?)$/i.test(file.name)) continue;
        const path = `${user?.id ?? getStoredSession()?.user.id ?? "teacher"}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "-")}`;
        const response = await fetch(`${supabaseConfig.url}/storage/v1/object/teaching-materials/${path}`, { method: "POST", headers: { apikey: supabaseConfig.anonKey, Authorization: `Bearer ${getStoredSession()?.access_token ?? supabaseConfig.anonKey}`, "Content-Type": file.type || "application/octet-stream", "x-upsert": "false" }, body: file });
        if (!response.ok) throw new Error(await response.text());
        const publicUrl = `${supabaseConfig.url}/storage/v1/object/public/teaching-materials/${path}`;
        await supabaseRequest("resources", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ title: file.name, subject_name: assignedSubject, url: publicUrl, resource_type: "file", teacher_id: user?.id ?? getStoredSession()?.user.id }) });
        uploaded.push({ name: file.name, url: publicUrl });
      }
      setFiles((current) => [...uploaded, ...current]);
      if (uploaded.length) toast.success(`${uploaded.length} file${uploaded.length === 1 ? "" : "s"} uploaded`);
      else toast.error("Choose a PDF, PPT, PPTX, DOC, or DOCX file.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Upload failed"); }
    finally { setBusy(false); }
  };
  const addLink = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      const parsed = new URL(url);
      if (!/^https?:$/.test(parsed.protocol)) throw new Error("Use an http or https URL.");
      await supabaseRequest("resources", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ title: title.trim() || parsed.hostname, subject_name: assignedSubject, url: parsed.toString(), resource_type: "link", teacher_id: user?.id ?? getStoredSession()?.user.id }) });
      setFiles((current) => [{ name: title.trim() || parsed.hostname, url: parsed.toString() }, ...current]);
      setTitle(""); setUrl(""); toast.success("Shared link saved");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not save link"); }
  };
  const onDrop = (event: DragEvent<HTMLDivElement>) => { event.preventDefault(); setDragging(false); void upload(event.dataTransfer.files); };
  return <div className="space-y-6 pb-10"><header><p className="text-xs font-bold uppercase tracking-[0.15em] text-blue-600">Faculty library · {assignedSubject || "No subject assigned"}</p><h1 className="mt-2 text-3xl font-bold text-slate-950">Resources</h1><p className="mt-2 text-sm text-slate-500">Upload class files to teaching-materials or share a trusted web resource.</p></header><section onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={onDrop} className={`rounded-2xl border-2 border-dashed p-8 text-center transition ${dragging ? "border-blue-400 bg-blue-50" : "border-slate-300 bg-white"}`}><Upload className="mx-auto size-8 text-blue-600" /><h2 className="mt-3 font-bold text-slate-900">Drop files here or browse</h2><p className="mt-1 text-sm text-slate-500">PDF, PPT/PPTX, DOC/DOCX · Supabase Storage bucket: teaching-materials</p><input ref={inputRef} type="file" multiple accept=".pdf,.ppt,.pptx,.doc,.docx" className="sr-only" onChange={(event) => { if (event.target.files) void upload(event.target.files); event.target.value = ""; }} /><Button type="button" disabled={busy} onClick={() => inputRef.current?.click()} className="mt-4 rounded-xl bg-blue-600 text-white">{busy ? "Uploading…" : "Choose files"}</Button></section><section className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="flex items-center gap-2 font-bold"><Link2 className="size-4 text-violet-600" /> Shared links</h2><form onSubmit={addLink} className="mt-4 grid gap-3 sm:grid-cols-[1fr_2fr_auto]"><input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Resource title (optional)" className="h-11 rounded-xl border border-slate-200 px-3 text-sm" /><input type="url" required value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://…" className="h-11 rounded-xl border border-slate-200 px-3 text-sm" /><Button type="submit" className="h-11 rounded-xl bg-slate-900 text-white"><Plus className="size-4" /> Save link</Button></form></section><section className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="font-bold text-slate-900">Materials & links</h2><div className="mt-4 space-y-2">{files.map((file) => <a key={file.url} href={file.url} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-xl border border-slate-100 p-3 hover:bg-slate-50"><FileText className="size-4 text-blue-600" /><span className="flex-1 truncate text-sm font-semibold">{file.name}</span><span className="text-xs font-bold text-blue-700">Open</span></a>)}</div></section></div>;
}
