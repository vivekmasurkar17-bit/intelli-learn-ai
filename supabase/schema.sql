create extension if not exists "uuid-ossp";

do $$
begin
  if not exists (select 1 from pg_type where typname = 'app_role') then
    create type public.app_role as enum ('student', 'teacher', 'placement_officer', 'recruiter', 'admin');
  end if;
end $$;

-- Core user & profile tables (Stage I)
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default 'New learner',
  full_name text not null default 'New learner',
  email text not null unique,
  role public.app_role not null default 'student',
  status text not null default 'Active' check (status in ('Active', 'Suspended', 'Pending')),
  department text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  role public.app_role not null default 'student',
  avatar_url text,
  department text,
  academic_year text,
  current_semester integer check (current_semester between 1 and 12),
  cgpa numeric(4,2) check (cgpa between 0 and 10),
  skills text[] not null default '{}',
  interests text[] not null default '{}',
  career_goals text,
  resume_url text,
  github_url text,
  leetcode_url text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- Academic structure tables (Stage I)
create table if not exists public.branches (
  id uuid primary key default uuid_generate_v4(),
  code text not null unique,
  name text not null,
  department text not null,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.divisions (
  id uuid primary key default uuid_generate_v4(),
  branch_id uuid not null references public.branches(id) on delete cascade,
  name text not null,
  academic_year text not null,
  semester integer not null check (semester between 1 and 12),
  created_at timestamptz not null default timezone('utc', now()),
  unique (branch_id, name, academic_year, semester)
);

create table if not exists public.subjects (
  id uuid primary key default uuid_generate_v4(),
  branch_id uuid references public.branches(id) on delete set null,
  subject_code text not null unique,
  subject_name text not null,
  semester integer check (semester between 1 and 12),
  credits integer check (credits between 1 and 10),
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.student_profiles (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null unique references public.users(id) on delete cascade,
  roll_number text unique,
  branch_id uuid references public.branches(id) on delete set null,
  division_id uuid references public.divisions(id) on delete set null,
  academic_year text,
  current_semester integer check (current_semester between 1 and 12),
  cgpa numeric(4,2) check (cgpa between 0 and 10),
  attendance_percentage numeric(5,2) check (attendance_percentage between 0 and 100),
  skills text[] not null default '{}',
  interests text[] not null default '{}',
  career_goals text,
  resume_url text,
  github_url text,
  leetcode_url text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.teacher_assignments (
  id uuid primary key default uuid_generate_v4(),
  teacher_id uuid not null references public.users(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete cascade,
  subject_name text not null,
  branch_id uuid references public.branches(id) on delete set null,
  division_id uuid references public.divisions(id) on delete set null,
  academic_year text,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.academic_records (
  id uuid primary key default uuid_generate_v4(),
  student_id uuid not null references public.users(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  semester integer not null check (semester between 1 and 12),
  marks_obtained numeric(5,2) check (marks_obtained between 0 and 100),
  max_marks numeric(5,2) not null default 100,
  attendance_pct numeric(5,2) check (attendance_pct between 0 and 100),
  assignment_status text not null default 'Pending',
  grade text,
  recorded_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.performance_predictions (
  id uuid primary key default uuid_generate_v4(),
  student_id uuid not null references public.users(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  predicted_sgpa numeric(4,2) check (predicted_sgpa between 0 and 10),
  predicted_percentage numeric(5,2) check (predicted_percentage between 0 and 100),
  risk_level text not null default 'low' check (risk_level in ('low', 'medium', 'high')),
  confidence_score numeric(5,2) check (confidence_score between 0 and 100),
  model_version text not null default 'stage-1-v1',
  factors jsonb not null default '{}'::jsonb,
  predicted_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.weak_areas (
  id uuid primary key default uuid_generate_v4(),
  student_id uuid not null references public.users(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  topic text not null,
  severity text not null default 'medium' check (severity in ('low', 'medium', 'high')),
  current_score numeric(5,2) check (current_score between 0 and 100),
  target_score numeric(5,2) check (target_score between 0 and 100),
  recommendation text,
  detected_at timestamptz not null default timezone('utc', now()),
  resolved_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);

-- Supporting academic, analytics, attendance, mentorship & notifications tables
create table if not exists public.semesters (
  id uuid primary key default uuid_generate_v4(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  semester_number integer not null check (semester_number between 1 and 12),
  academic_year text not null,
  sgpa numeric(4,2) check (sgpa between 0 and 10),
  attendance_percentage numeric(5,2) check (attendance_percentage between 0 and 100),
  created_at timestamptz not null default timezone('utc', now()),
  unique(student_id, semester_number, academic_year)
);

create table if not exists public.subject_records (
  id uuid primary key default uuid_generate_v4(),
  semester_id uuid not null references public.semesters(id) on delete cascade,
  subject_code text not null,
  subject_name text not null,
  marks numeric(5,2) check (marks between 0 and 100),
  attendance_percentage numeric(5,2) check (attendance_percentage between 0 and 100),
  grade text,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.certifications (
  id uuid primary key default uuid_generate_v4(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  issuer text,
  issued_on date,
  credential_url text,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.projects (
  id uuid primary key default uuid_generate_v4(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text,
  technologies text[] not null default '{}',
  project_url text,
  started_on date,
  completed_on date,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.internships (
  id uuid primary key default uuid_generate_v4(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  company_name text not null,
  role_title text,
  start_date date,
  end_date date,
  description text,
  certificate_url text,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.applications (
  id uuid primary key default uuid_generate_v4(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  company_name text not null,
  position_title text not null,
  application_type text not null default 'Job' check (application_type in ('Job', 'Internship', 'Placement')),
  status text not null default 'Under Review' check (status in ('Under Review', 'Interview Scheduled', 'Shortlisted', 'Rejected')),
  submitted_at date not null default current_date,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.student_analytics (
  id uuid primary key default uuid_generate_v4(),
  roll_number text not null,
  student_name text not null,
  subject_name text not null,
  teacher_name text not null,
  marks_obtained numeric(5,2) not null default 0,
  attendance_pct numeric(5,2) not null default 0,
  assignment_status text not null default 'Pending',
  department text not null,
  semester text not null,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.attendance_sessions (
  id uuid primary key default uuid_generate_v4(),
  session_code text not null unique,
  subject text not null,
  teacher_id uuid references auth.users(id) on delete set null,
  expires_at timestamptz not null,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.attendance_logs (
  id uuid primary key default uuid_generate_v4(),
  session_id uuid not null references public.attendance_sessions(id) on delete cascade,
  student_id text not null,
  student_name text,
  student_email text,
  roll_number text,
  subject text not null,
  marked_at timestamptz not null default timezone('utc', now()),
  session_date text default 'Today',
  status text not null default 'Present'
);

create table if not exists public.targeted_materials (
  id uuid primary key default uuid_generate_v4(),
  student_id text,
  student_name text,
  teacher_id uuid references auth.users(id) on delete set null,
  teacher_name text,
  subject text,
  subject_name text,
  title text not null,
  description text,
  material_type text,
  resource_url text,
  url text,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.resources (
  id uuid primary key default uuid_generate_v4(),
  title text not null,
  subject_name text,
  url text not null,
  resource_type text not null default 'link',
  teacher_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.notifications (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  message text not null,
  is_read boolean not null default false,
  action_url text default '/',
  created_at timestamptz not null default timezone('utc', now())
);

-- Phase-II tables (retained for forward compatibility)
create table if not exists public.ai_student_memory (
  id uuid primary key default uuid_generate_v4(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  memory_type text not null check (memory_type in ('struggle', 'strength', 'quiz_performance', 'weak_concept', 'tutor_action')),
  concept text not null,
  context text not null,
  severity text not null default 'low' check (severity in ('low', 'medium', 'high')),
  score numeric(5,2),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.interview_scorecards (
  id uuid primary key default uuid_generate_v4(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  interview_type text not null default 'AI mock interview',
  overall_score numeric(5,2) not null check (overall_score between 0 and 100),
  clarity_score numeric(5,2) not null check (clarity_score between 0 and 100),
  technical_accuracy numeric(5,2) not null check (technical_accuracy between 0 and 100),
  improvement_areas text[] not null default '{}',
  transcript jsonb not null default '[]'::jsonb,
  completed_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.course_progress (
  id uuid primary key default uuid_generate_v4(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  course_slug text not null,
  lesson_id text not null,
  completed_at timestamptz not null default timezone('utc', now()),
  unique(student_id, course_slug, lesson_id)
);

-- SECURITY DEFINER helper to avoid RLS infinite recursion on users/profiles
    create or replace function public.current_user_role()
returns public.app_role language sql stable security definer set search_path = public as $$
  select coalesce(
    (select role::text from public.users where id = auth.uid()),
    (select role::text from public.profiles where id = auth.uid()),
    'student'
  )::public.app_role
  $$;

-- Auth signup trigger: automatically create matching rows in public.users & public.profiles
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  resolved_name text;
  resolved_role public.app_role;
  resolved_dept text;
begin
  resolved_name := coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(new.email, '@', 1), 'New learner');
  resolved_dept := new.raw_user_meta_data->>'department';
  resolved_role := case lower(coalesce(new.raw_app_meta_data->>'role', 'student'))
    when 'teacher' then 'teacher'::public.app_role
    when 'placement_officer' then 'placement_officer'::public.app_role
    when 'recruiter' then 'recruiter'::public.app_role
    when 'admin' then 'admin'::public.app_role
    else 'student'::public.app_role
  end;

  insert into public.users (id, name, full_name, email, role, department)
  values (new.id, resolved_name, resolved_name, new.email, resolved_role, resolved_dept)
  on conflict (id) do nothing;

  insert into public.profiles (id, full_name, email, role, department)
  values (new.id, resolved_name, new.email, resolved_role, resolved_dept)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

create or replace function public.prevent_profile_role_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() = old.id and public.current_user_role() <> 'admin' and new.role is distinct from old.role then
    new.role := old.role;
  end if;
  return new;
end;
$$;

drop trigger if exists on_profile_role_change on public.profiles;
create trigger on_profile_role_change before update on public.profiles for each row execute procedure public.prevent_profile_role_change();

-- Enable RLS across all tables
alter table public.users enable row level security;
alter table public.profiles enable row level security;
alter table public.branches enable row level security;
alter table public.divisions enable row level security;
alter table public.subjects enable row level security;
alter table public.student_profiles enable row level security;
alter table public.teacher_assignments enable row level security;
alter table public.academic_records enable row level security;
alter table public.performance_predictions enable row level security;
alter table public.weak_areas enable row level security;
alter table public.semesters enable row level security;
alter table public.subject_records enable row level security;
alter table public.certifications enable row level security;
alter table public.projects enable row level security;
alter table public.internships enable row level security;
alter table public.applications enable row level security;
alter table public.student_analytics enable row level security;
alter table public.attendance_sessions enable row level security;
alter table public.attendance_logs enable row level security;
alter table public.targeted_materials enable row level security;
alter table public.resources enable row level security;
alter table public.notifications enable row level security;
alter table public.ai_student_memory enable row level security;
alter table public.interview_scorecards enable row level security;
alter table public.course_progress enable row level security;

-- RLS Policies: users (non-recursive via auth.uid() & current_user_role())
drop policy if exists "Users can view own user row" on public.users;
create policy "Users can view own user row" on public.users for select using (auth.uid() = id);

drop policy if exists "Staff and admins can view users" on public.users;
create policy "Staff and admins can view users" on public.users for select using (public.current_user_role() in ('teacher', 'placement_officer', 'recruiter', 'admin'));

drop policy if exists "Users can update own user row" on public.users;
create policy "Users can update own user row" on public.users for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "Admins can manage all users" on public.users;
create policy "Admins can manage all users" on public.users for all using (public.current_user_role() = 'admin') with check (public.current_user_role() = 'admin');

-- RLS Policies: profiles
drop policy if exists "Users can view their own profile" on public.profiles;
create policy "Users can view their own profile" on public.profiles for select using (auth.uid() = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile" on public.profiles for update using (auth.uid() = id);

drop policy if exists "Teaching and placement roles can view student profiles" on public.profiles;
create policy "Teaching and placement roles can view student profiles" on public.profiles for select using (public.current_user_role() in ('teacher', 'placement_officer', 'recruiter', 'admin') and role = 'student');

-- RLS Policies: branches, divisions, subjects
drop policy if exists "Authenticated users can view branches" on public.branches;
create policy "Authenticated users can view branches" on public.branches for select using (auth.role() = 'authenticated');
drop policy if exists "Admins can manage branches" on public.branches;
create policy "Admins can manage branches" on public.branches for all using (public.current_user_role() = 'admin') with check (public.current_user_role() = 'admin');

drop policy if exists "Authenticated users can view divisions" on public.divisions;
create policy "Authenticated users can view divisions" on public.divisions for select using (auth.role() = 'authenticated');
drop policy if exists "Admins can manage divisions" on public.divisions;
create policy "Admins can manage divisions" on public.divisions for all using (public.current_user_role() = 'admin') with check (public.current_user_role() = 'admin');

drop policy if exists "Authenticated users can view subjects" on public.subjects;
create policy "Authenticated users can view subjects" on public.subjects for select using (auth.role() = 'authenticated');
drop policy if exists "Admins and teachers can manage subjects" on public.subjects;
create policy "Admins and teachers can manage subjects" on public.subjects for all using (public.current_user_role() in ('admin', 'teacher')) with check (public.current_user_role() in ('admin', 'teacher'));

-- RLS Policies: student_profiles
drop policy if exists "Students can manage own student_profile" on public.student_profiles;
create policy "Students can manage own student_profile" on public.student_profiles for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Staff can view student_profiles" on public.student_profiles;
create policy "Staff can view student_profiles" on public.student_profiles for select using (public.current_user_role() in ('teacher', 'placement_officer', 'recruiter', 'admin'));

-- RLS Policies: teacher_assignments
drop policy if exists "Teachers can view own assignments" on public.teacher_assignments;
create policy "Teachers can view own assignments" on public.teacher_assignments for select using (auth.uid() = teacher_id or public.current_user_role() in ('admin', 'placement_officer'));
drop policy if exists "Admins can manage teacher_assignments" on public.teacher_assignments;
create policy "Admins can manage teacher_assignments" on public.teacher_assignments for all using (public.current_user_role() = 'admin') with check (public.current_user_role() = 'admin');

-- RLS Policies: academic_records, performance_predictions, weak_areas
drop policy if exists "Students can view own academic_records" on public.academic_records;
create policy "Students can view own academic_records" on public.academic_records for select using (auth.uid() = student_id);
drop policy if exists "Teachers and admins can manage academic_records" on public.academic_records;
create policy "Teachers and admins can manage academic_records" on public.academic_records for all using (public.current_user_role() in ('teacher', 'admin')) with check (public.current_user_role() in ('teacher', 'admin'));
drop policy if exists "Placement roles can view academic_records" on public.academic_records;
create policy "Placement roles can view academic_records" on public.academic_records for select using (public.current_user_role() in ('placement_officer', 'recruiter'));

drop policy if exists "Students can view own performance_predictions" on public.performance_predictions;
create policy "Students can view own performance_predictions" on public.performance_predictions for select using (auth.uid() = student_id);
drop policy if exists "Staff can manage performance_predictions" on public.performance_predictions;
create policy "Staff can manage performance_predictions" on public.performance_predictions for all using (public.current_user_role() in ('teacher', 'placement_officer', 'admin')) with check (public.current_user_role() in ('teacher', 'placement_officer', 'admin'));

drop policy if exists "Students can view own weak_areas" on public.weak_areas;
create policy "Students can view own weak_areas" on public.weak_areas for select using (auth.uid() = student_id);
drop policy if exists "Teachers and admins can manage weak_areas" on public.weak_areas;
create policy "Teachers and admins can manage weak_areas" on public.weak_areas for all using (public.current_user_role() in ('teacher', 'admin')) with check (public.current_user_role() in ('teacher', 'admin'));

-- RLS Policies: semesters, subject_records, certifications, projects, internships, applications
drop policy if exists "Users can view their own semesters" on public.semesters;
create policy "Users can view their own semesters" on public.semesters for select using (auth.uid() = student_id);
drop policy if exists "Users can manage their own semesters" on public.semesters;
create policy "Users can manage their own semesters" on public.semesters for all using (auth.uid() = student_id) with check (auth.uid() = student_id);
drop policy if exists "Teaching and placement roles can view semesters" on public.semesters;
create policy "Teaching and placement roles can view semesters" on public.semesters for select using (public.current_user_role() in ('teacher', 'placement_officer', 'admin'));

drop policy if exists "Users can view their own subject records" on public.subject_records;
create policy "Users can view their own subject records" on public.subject_records for select using (exists (select 1 from public.semesters where semesters.id = subject_records.semester_id and semesters.student_id = auth.uid()));
drop policy if exists "Users can manage their own subject records" on public.subject_records;
create policy "Users can manage their own subject records" on public.subject_records for all using (exists (select 1 from public.semesters where semesters.id = subject_records.semester_id and semesters.student_id = auth.uid())) with check (exists (select 1 from public.semesters where semesters.id = subject_records.semester_id and semesters.student_id = auth.uid()));
drop policy if exists "Teaching and placement roles can view subject records" on public.subject_records;
create policy "Teaching and placement roles can view subject records" on public.subject_records for select using (public.current_user_role() in ('teacher', 'placement_officer', 'admin'));

drop policy if exists "Users can manage their own certifications" on public.certifications;
create policy "Users can manage their own certifications" on public.certifications for all using (auth.uid() = student_id) with check (auth.uid() = student_id);
drop policy if exists "Teaching and placement roles can view certifications" on public.certifications;
create policy "Teaching and placement roles can view certifications" on public.certifications for select using (public.current_user_role() in ('teacher', 'placement_officer', 'admin'));

drop policy if exists "Users can manage their own projects" on public.projects;
create policy "Users can manage their own projects" on public.projects for all using (auth.uid() = student_id) with check (auth.uid() = student_id);
drop policy if exists "Teaching and placement roles can view projects" on public.projects;
create policy "Teaching and placement roles can view projects" on public.projects for select using (public.current_user_role() in ('teacher', 'placement_officer', 'admin'));

drop policy if exists "Users can manage their own internships" on public.internships;
create policy "Users can manage their own internships" on public.internships for all using (auth.uid() = student_id) with check (auth.uid() = student_id);
drop policy if exists "Teaching and placement roles can view internships" on public.internships;
create policy "Teaching and placement roles can view internships" on public.internships for select using (public.current_user_role() in ('teacher', 'placement_officer', 'admin'));

drop policy if exists "Students can view their own applications" on public.applications;
create policy "Students can view their own applications" on public.applications for select using (auth.uid() = student_id);
drop policy if exists "Students can submit their own applications" on public.applications;
create policy "Students can submit their own applications" on public.applications for insert with check (auth.uid() = student_id);
drop policy if exists "Students can update their own applications" on public.applications;
create policy "Students can update their own applications" on public.applications for update using (auth.uid() = student_id) with check (auth.uid() = student_id);
drop policy if exists "Placement roles can view student applications" on public.applications;
create policy "Placement roles can view student applications" on public.applications for select using (public.current_user_role() in ('placement_officer', 'recruiter', 'admin'));

-- RLS Policies: student_analytics, attendance, targeted_materials, resources, notifications
drop policy if exists "Authenticated users can view student_analytics" on public.student_analytics;
create policy "Authenticated users can view student_analytics" on public.student_analytics for select using (auth.role() = 'authenticated');
drop policy if exists "Teachers and admins can manage student_analytics" on public.student_analytics;
create policy "Teachers and admins can manage student_analytics" on public.student_analytics for all using (public.current_user_role() in ('teacher', 'admin')) with check (public.current_user_role() in ('teacher', 'admin'));

drop policy if exists "Authenticated users can view attendance_sessions" on public.attendance_sessions;
create policy "Authenticated users can view attendance_sessions" on public.attendance_sessions for select using (auth.role() = 'authenticated');
drop policy if exists "Teachers and admins can manage attendance_sessions" on public.attendance_sessions;
create policy "Teachers and admins can manage attendance_sessions" on public.attendance_sessions for all using (public.current_user_role() in ('teacher', 'admin')) with check (public.current_user_role() in ('teacher', 'admin'));

drop policy if exists "Authenticated users can view attendance_logs" on public.attendance_logs;
create policy "Authenticated users can view attendance_logs" on public.attendance_logs for select using (auth.role() = 'authenticated');
drop policy if exists "Authenticated users can mark attendance_logs" on public.attendance_logs;
create policy "Authenticated users can mark attendance_logs" on public.attendance_logs for insert with check (auth.role() = 'authenticated');
drop policy if exists "Teachers and admins can manage attendance_logs" on public.attendance_logs;
create policy "Teachers and admins can manage attendance_logs" on public.attendance_logs for delete using (public.current_user_role() in ('teacher', 'admin'));

drop policy if exists "Students and staff can view targeted_materials" on public.targeted_materials;
create policy "Students and staff can view targeted_materials" on public.targeted_materials for select using (student_id is null or student_id = auth.uid()::text or public.current_user_role() in ('teacher', 'admin'));
drop policy if exists "Teachers and admins can manage targeted_materials" on public.targeted_materials;
create policy "Teachers and admins can manage targeted_materials" on public.targeted_materials for all using (public.current_user_role() in ('teacher', 'admin')) with check (public.current_user_role() in ('teacher', 'admin'));

drop policy if exists "Authenticated users can view resources" on public.resources;
create policy "Authenticated users can view resources" on public.resources for select using (auth.role() = 'authenticated');
drop policy if exists "Teachers and admins can manage resources" on public.resources;
create policy "Teachers and admins can manage resources" on public.resources for all using (public.current_user_role() in ('teacher', 'admin')) with check (public.current_user_role() in ('teacher', 'admin'));

drop policy if exists "Users can view own notifications" on public.notifications;
create policy "Users can view own notifications" on public.notifications for select using (auth.uid() = user_id);
drop policy if exists "Users can update own notifications" on public.notifications;
create policy "Users can update own notifications" on public.notifications for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Authenticated users can create notifications" on public.notifications;
create policy "Authenticated users can create notifications" on public.notifications for insert with check (auth.role() = 'authenticated');

-- RLS Policies: Phase-II tables
drop policy if exists "Users can view their own AI learning memory" on public.ai_student_memory;
create policy "Users can view their own AI learning memory" on public.ai_student_memory for select using (auth.uid() = student_id);
drop policy if exists "Users can add to their own AI learning memory" on public.ai_student_memory;
create policy "Users can add to their own AI learning memory" on public.ai_student_memory for insert with check (auth.uid() = student_id);

drop policy if exists "Students can view their own interview scorecards" on public.interview_scorecards;
create policy "Students can view their own interview scorecards" on public.interview_scorecards for select using (auth.uid() = student_id);
drop policy if exists "Students can save their own interview scorecards" on public.interview_scorecards;
create policy "Students can save their own interview scorecards" on public.interview_scorecards for insert with check (auth.uid() = student_id);
drop policy if exists "Placement roles can view interview scorecards" on public.interview_scorecards;
create policy "Placement roles can view interview scorecards" on public.interview_scorecards for select using (public.current_user_role() in ('placement_officer', 'recruiter', 'admin'));

drop policy if exists "Students can view their own course progress" on public.course_progress;
create policy "Students can view their own course progress" on public.course_progress for select using (auth.uid() = student_id);
drop policy if exists "Students can save their own course progress" on public.course_progress;
create policy "Students can save their own course progress" on public.course_progress for insert with check (auth.uid() = student_id);
drop policy if exists "Teachers and placement roles can view course progress" on public.course_progress;
create policy "Teachers and placement roles can view course progress" on public.course_progress for select using (public.current_user_role() in ('teacher', 'placement_officer', 'admin'));
