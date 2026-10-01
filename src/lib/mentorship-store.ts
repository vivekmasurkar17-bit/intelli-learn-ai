export type MentorshipMaterial = { id: string; student: string; subject: string; title: string; type: "Note" | "Video" | "Link"; url: string; sender: string; createdAt: string };
export type MaterialRequest = { id: string; student: string; subject: string; topic: string; status: "Open" | "Fulfilled"; createdAt: string };

const materialsKey = "intellilearn-mentorship-materials";
const requestsKey = "intellilearn-mentorship-requests";

function read<T>(key: string): T[] {
  if (typeof window === "undefined") return [];
  const value = window.localStorage.getItem(key);
  if (!value) return [];
  try { return JSON.parse(value) as T[]; } catch { window.localStorage.removeItem(key); return []; }
}
export function getMaterials() { return read<MentorshipMaterial>(materialsKey); }
export function saveMaterial(material: MentorshipMaterial) { const next = [material, ...getMaterials()]; window.localStorage.setItem(materialsKey, JSON.stringify(next)); window.dispatchEvent(new Event("mentorship-updated")); }
export function getRequests() { return read<MaterialRequest>(requestsKey); }
export function saveRequest(request: MaterialRequest) { const next = [request, ...getRequests()]; window.localStorage.setItem(requestsKey, JSON.stringify(next)); window.dispatchEvent(new Event("mentorship-updated")); }
export function fulfillRequest(id: string) { const next = getRequests().map((request) => request.id === id ? { ...request, status: "Fulfilled" as const } : request); window.localStorage.setItem(requestsKey, JSON.stringify(next)); window.dispatchEvent(new Event("mentorship-updated")); }
