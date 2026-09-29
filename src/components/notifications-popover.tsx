"use client";

import { useState } from "react";
import { Bell, Check, Clock3, GraduationCap, X } from "lucide-react";

type Notification = {
  id: string;
  title: string;
  detail: string;
  time: string;
  icon: typeof Bell;
  tone: string;
};

const initialNotifications: Notification[] = [
  { id: "assignment-due", title: "DSA assignment due tomorrow", detail: "Graph traversal problem set", time: "10 min ago", icon: Clock3, tone: "bg-blue-50 text-blue-600" },
  { id: "grade-published", title: "New grade published", detail: "Database Management Systems · 92%", time: "Yesterday", icon: GraduationCap, tone: "bg-emerald-50 text-emerald-600" },
  { id: "placement-interview", title: "Placement interview scheduled", detail: "Vertex Labs · 18 Apr at 11:00 AM", time: "Monday", icon: Bell, tone: "bg-violet-50 text-violet-600" },
];

export function NotificationsPopover() {
  const [open, setOpen] = useState(false);
  const [readIds, setReadIds] = useState<string[]>([]);
  const unreadCount = initialNotifications.length - readIds.length;
  const markAllAsRead = () => setReadIds(initialNotifications.map((notification) => notification.id));
  const toggleRead = (id: string) => setReadIds((current) => current.includes(id) ? current : [...current, id]);

  return <div className="relative"><button type="button" aria-label="Notifications" aria-expanded={open} onClick={() => setOpen((current) => !current)} className="relative rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"><Bell className="size-[19px]" />{unreadCount > 0 && <span aria-label={`${unreadCount} unread notifications`} className="absolute -right-0.5 -top-0.5 flex min-w-4 items-center justify-center rounded-full bg-blue-500 px-1 py-0.5 text-[9px] font-bold leading-none text-white ring-2 ring-white">{unreadCount}</span>}</button>{open && <div role="dialog" aria-label="Notifications" className="absolute right-0 top-12 z-[100] w-[min(360px,calc(100vw-32px))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-950/20"><div className="flex items-start justify-between gap-4 border-b border-slate-100 px-4 py-4"><div><p className="text-sm font-bold text-slate-900">Notifications</p><p className="mt-1 text-xs text-slate-500">Your latest system alerts</p></div><div className="flex items-center gap-1"><button type="button" onClick={markAllAsRead} disabled={!unreadCount} className="rounded-lg px-2 py-1.5 text-[11px] font-bold text-blue-600 hover:bg-blue-50 disabled:cursor-default disabled:text-slate-300">Mark all as read</button><button type="button" aria-label="Close notifications" onClick={() => setOpen(false)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"><X className="size-4" /></button></div></div><div className="max-h-[360px] overflow-y-auto p-2">{initialNotifications.map((notification) => { const Icon = notification.icon; const isRead = readIds.includes(notification.id); return <button type="button" key={notification.id} onClick={() => toggleRead(notification.id)} className={`flex w-full items-start gap-3 rounded-xl p-3 text-left transition hover:bg-slate-50 ${isRead ? "opacity-60" : ""}`}><span className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${notification.tone}`}><Icon className="size-4" /></span><span className="min-w-0 flex-1"><span className="flex items-start justify-between gap-2"><span className="text-xs font-bold text-slate-800">{notification.title}</span>{!isRead && <span className="mt-1 size-1.5 shrink-0 rounded-full bg-blue-500" />}</span><span className="mt-1 block text-[11px] leading-5 text-slate-500">{notification.detail}</span><span className="mt-1 flex items-center gap-1 text-[10px] font-medium text-slate-400">{isRead && <Check className="size-3 text-emerald-500" />}{notification.time}</span></span></button>; })}</div></div>}</div>;
}
