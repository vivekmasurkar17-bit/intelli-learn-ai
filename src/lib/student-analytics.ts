import { hasSupabaseConfig, supabaseRequest } from "@/lib/supabase";

export type StudentAnalyticsRecord = {
  id?: string | number;
  roll_number: string;
  student_name: string;
  subject_name: string;
  teacher_name: string;
  marks: number;
  attendance: number;
  status: string;
  department: string;
  semester: string | number;
  assignment_status: string;
};

export async function fetchStudentAnalytics() {
  if (!hasSupabaseConfig) return [] as StudentAnalyticsRecord[];
  return supabaseRequest<StudentAnalyticsRecord[]>("student_analytics?select=id,roll_number,student_name,subject_name,teacher_name,marks,attendance,status");
}
