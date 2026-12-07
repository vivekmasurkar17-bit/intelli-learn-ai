"use client";

import Link from "next/link";
import { ArrowLeft, Clock3, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PhaseTwoGate({
  title,
  description,
  modules = [],
  onBack,
  backHref,
}: {
  title: string;
  description: string;
  modules?: string[];
  onBack?: () => void;
  backHref?: string;
}) {
  return (
    <div className="mx-auto max-w-3xl py-8">
      <div className="rounded-3xl border border-slate-200/80 bg-white p-8 shadow-sm shadow-slate-200/40">
        <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.12em] text-amber-700">
          <Clock3 className="size-3.5" />
          Coming in Phase II
        </div>
        <h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-950 md:text-3xl">
          {title}
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">{description}</p>

        {modules.length > 0 && (
          <div className="mt-6 rounded-2xl border border-slate-100 bg-slate-50 p-4">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
              <Sparkles className="size-3.5 text-blue-500" />
              Planned Phase-II capabilities
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {modules.map((item) => (
                <span
                  key={item}
                  className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="mt-7 flex flex-wrap gap-3">
          {onBack && (
            <Button
              type="button"
              onClick={onBack}
              className="h-10 rounded-xl bg-slate-950 px-4 text-sm font-semibold text-white hover:bg-slate-800"
            >
              <ArrowLeft className="size-4" />
              Back to Overview
            </Button>
          )}
          {backHref && (
            <Link
              href={backHref}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-slate-950 px-4 text-sm font-semibold text-white hover:bg-slate-800"
            >
              <ArrowLeft className="size-4" />
              Back to Workspace
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
