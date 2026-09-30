export type SubjectMark = { subject: string; teacher: string; mark: number; classAverage: number };
export type MentorshipMaterial = { id: string; student: string; subject: string; title: string; type: "Note" | "Video" | "Link"; url: string; sender: string; createdAt: string };
export type MaterialRequest = { id: string; student: string; subject: string; topic: string; status: "Open" | "Fulfilled"; createdAt: string };

export const subjectMarks: SubjectMark[] = [
  { subject: "Data Structures", teacher: "Dr. Meera Iyer", mark: 78, classAverage: 72 },
  { subject: "Database Systems", teacher: "Prof. Arjun Rao", mark: 46, classAverage: 68 },
  { subject: "Machine Learning", teacher: "Dr. Meera Iyer", mark: 84, classAverage: 76 },
  { subject: "Web Engineering", teacher: "Prof. Kavya Menon", mark: 61, classAverage: 64 },
];

const materialsKey = "intellilearn-mentorship-materials";
const requestsKey = "intellilearn-mentorship-requests";
const seededMaterials: MentorshipMaterial[] = [
  { id: "material-1", student: "Aarav Sharma", subject: "Data Structures", title: "Graph traversal revision notes", type: "Note", url: "https://example.edu/graph-notes", sender: "Dr. Meera Iyer", createdAt: "Today" },
  { id: "material-2", student: "Aarav Sharma", subject: "Machine Learning", title: "Model evaluation walkthrough", type: "Video", url: "https://www.youtube.com/watch?v=example", sender: "Dr. Meera Iyer", createdAt: "Yesterday" },
];
const seededRequests: MaterialRequest[] = [
  { id: "request-1", student: "Aarav Sharma", subject: "Database Systems", topic: "Could you share notes on normalization and SQL joins?", status: "Open", createdAt: "Today" },
  { id: "request-2", student: "Ishita Rao", subject: "Data Structures", topic: "I need a practice set for trees before the quiz.", status: "Open", createdAt: "Yesterday" },
];

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  const value = window.localStorage.getItem(key);
  return value ? JSON.parse(value) as T : fallback;
}
export function getMaterials() { return read(materialsKey, seededMaterials); }
export function saveMaterial(material: MentorshipMaterial) { const next = [material, ...getMaterials()]; window.localStorage.setItem(materialsKey, JSON.stringify(next)); window.dispatchEvent(new Event("mentorship-updated")); }
export function getRequests() { return read(requestsKey, seededRequests); }
export function saveRequest(request: MaterialRequest) { const next = [request, ...getRequests()]; window.localStorage.setItem(requestsKey, JSON.stringify(next)); window.dispatchEvent(new Event("mentorship-updated")); }
export function fulfillRequest(id: string) { const next = getRequests().map((request) => request.id === id ? { ...request, status: "Fulfilled" as const } : request); window.localStorage.setItem(requestsKey, JSON.stringify(next)); window.dispatchEvent(new Event("mentorship-updated")); }
