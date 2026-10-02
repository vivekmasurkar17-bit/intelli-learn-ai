"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

type Props = { children: ReactNode };
type State = { hasError: boolean };

export class StudentDashboardErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Student dashboard render error", error, info);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return <div className="mx-auto flex min-h-[420px] max-w-xl items-center justify-center p-6"><section className="w-full rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-sm"><p className="text-xs font-bold uppercase tracking-[0.16em] text-rose-600">Student workspace unavailable</p><h1 className="mt-3 text-2xl font-bold text-slate-950">We couldn’t load this view</h1><p className="mt-2 text-sm leading-6 text-slate-500">Your dashboard is still safe. Try the view again or return to the overview.</p><div className="mt-6 flex flex-wrap justify-center gap-3"><Button type="button" onClick={() => this.setState({ hasError: false })} className="rounded-xl bg-blue-500 font-bold text-white hover:bg-blue-600">Try again</Button><Button type="button" variant="outline" onClick={() => { window.history.replaceState({}, "", "/student#overview"); window.dispatchEvent(new Event("workspace-view-changed")); this.setState({ hasError: false }); }} className="rounded-xl">Go to overview</Button></div></section></div>;
  }
}
