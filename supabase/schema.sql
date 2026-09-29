create extension if not exists "uuid-ossp";

create type public.app_role as enum ('student', 'teacher', 'placement_officer', 'recruiter', 'admin');

create table public.profiles (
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

create table public.semesters (
  id uuid primary key default uuid_generate_v4(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  semester_number integer not null check (semester_number between 1 and 12),
  academic_year text not null,
  sgpa numeric(4,2) check (sgpa between 0 and 10),
  attendance_percentage numeric(5,2) check (attendance_percentage between 0 and 100),
  created_at timestamptz not null default timezone('utc', now()),
  unique(student_id, semester_number, academic_year)
);

create table public.subject_records (
  id uuid primary key default uuid_generate_v4(),
  semester_id uuid not null references public.semesters(id) on delete cascade,
  subject_code text not null,
  subject_name text not null,
  marks numeric(5,2) check (marks between 0 and 100),
  attendance_percentage numeric(5,2) check (attendance_percentage between 0 and 100),
  grade text,
  created_at timestamptz not null default timezone('utc', now())
);

create table public.certifications (
  id uuid primary key default uuid_generate_v4(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  issuer text,
  issued_on date,
  credential_url text,
  created_at timestamptz not null default timezone('utc', now())
);

create table public.projects (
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

create table public.internships (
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

create table public.applications (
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

alter table public.profiles enable row level security;
alter table public.semesters enable row level security;
alter table public.subject_records enable row level security;
alter table public.certifications enable row level security;
alter table public.projects enable row level security;
alter table public.internships enable row level security;
alter table public.applications enable row level security;

create policy "Users can view their own profile" on public.profiles for select using (auth.uid() = id);
create policy "Users can update their own profile" on public.profiles for update using (auth.uid() = id);
create policy "Users can view their own semesters" on public.semesters for select using (auth.uid() = student_id);
create policy "Users can manage their own semesters" on public.semesters for all using (auth.uid() = student_id) with check (auth.uid() = student_id);
create policy "Users can view their own subject records" on public.subject_records for select using (exists (select 1 from public.semesters where semesters.id = subject_records.semester_id and semesters.student_id = auth.uid()));
create policy "Users can manage their own subject records" on public.subject_records for all using (exists (select 1 from public.semesters where semesters.id = subject_records.semester_id and semesters.student_id = auth.uid())) with check (exists (select 1 from public.semesters where semesters.id = subject_records.semester_id and semesters.student_id = auth.uid()));
create policy "Users can manage their own certifications" on public.certifications for all using (auth.uid() = student_id) with check (auth.uid() = student_id);
create policy "Users can manage their own projects" on public.projects for all using (auth.uid() = student_id) with check (auth.uid() = student_id);
create policy "Users can manage their own internships" on public.internships for all using (auth.uid() = student_id) with check (auth.uid() = student_id);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email, role, department)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', 'New learner'),
    new.email,
    case lower(coalesce(new.raw_app_meta_data->>'role', 'student'))
      when 'teacher' then 'teacher'::public.app_role
      when 'placement_officer' then 'placement_officer'::public.app_role
      when 'recruiter' then 'recruiter'::public.app_role
      when 'admin' then 'admin'::public.app_role
      else 'student'::public.app_role
    end,
    new.raw_user_meta_data->>'department'
  );
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

create or replace function public.prevent_profile_role_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() = old.id and new.role is distinct from old.role then
    new.role := old.role;
  end if;
  return new;
end;
$$;

create trigger on_profile_role_change before update on public.profiles for each row execute procedure public.prevent_profile_role_change();


create table public.ai_student_memory (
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

alter table public.ai_student_memory enable row level security;

create policy "Users can view their own AI learning memory" on public.ai_student_memory for select using (auth.uid() = student_id);
create policy "Users can add to their own AI learning memory" on public.ai_student_memory for insert with check (auth.uid() = student_id);


create table public.interview_scorecards (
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

alter table public.interview_scorecards enable row level security;

create policy "Students can view their own interview scorecards" on public.interview_scorecards for select using (auth.uid() = student_id);
create policy "Students can save their own interview scorecards" on public.interview_scorecards for insert with check (auth.uid() = student_id);
create policy "Placement roles can view interview scorecards" on public.interview_scorecards for select using (exists (select 1 from public.profiles where profiles.id = auth.uid() and profiles.role in ('placement_officer', 'recruiter', 'admin')));


create or replace function public.current_user_role()
returns public.app_role language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

create policy "Teaching and placement roles can view student profiles" on public.profiles for select using (public.current_user_role() in ('teacher', 'placement_officer', 'admin') and role = 'student');
create policy "Teaching and placement roles can view semesters" on public.semesters for select using (public.current_user_role() in ('teacher', 'placement_officer', 'admin'));
create policy "Teaching and placement roles can view subject records" on public.subject_records for select using (public.current_user_role() in ('teacher', 'placement_officer', 'admin'));
create policy "Teaching and placement roles can view certifications" on public.certifications for select using (public.current_user_role() in ('teacher', 'placement_officer', 'admin'));
create policy "Teaching and placement roles can view projects" on public.projects for select using (public.current_user_role() in ('teacher', 'placement_officer', 'admin'));
create policy "Teaching and placement roles can view internships" on public.internships for select using (public.current_user_role() in ('teacher', 'placement_officer', 'admin'));
create policy "Students can view their own applications" on public.applications for select using (auth.uid() = student_id);
create policy "Students can submit their own applications" on public.applications for insert with check (auth.uid() = student_id);
create policy "Students can update their own applications" on public.applications for update using (auth.uid() = student_id) with check (auth.uid() = student_id);
create policy "Placement roles can view student applications" on public.applications for select using (public.current_user_role() in ('placement_officer', 'recruiter', 'admin'));


create table public.course_progress (
  id uuid primary key default uuid_generate_v4(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  course_slug text not null,
  lesson_id text not null,
  completed_at timestamptz not null default timezone('utc', now()),
  unique(student_id, course_slug, lesson_id)
);

alter table public.course_progress enable row level security;

create policy "Students can view their own course progress" on public.course_progress for select using (auth.uid() = student_id);
create policy "Students can save their own course progress" on public.course_progress for insert with check (auth.uid() = student_id);
create policy "Teachers and placement roles can view course progress" on public.course_progress for select using (public.current_user_role() in ('teacher', 'placement_officer', 'admin'));
