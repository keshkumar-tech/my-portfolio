/** Shared domain types — mirrors the Django models / DRF serializers exactly. */

export type UserRole = "admin" | "viewer";

export interface AuthUser {
  id: number;
  email: string;
  username: string;
  role: UserRole;
}

export interface LoginResponse {
  access: string;
  refresh: string;
  user: AuthUser;
}

export interface Profile {
  id: number;
  user: number;
  email: string;
  role: UserRole;
  full_name: string;
  avatar: string | null;
  tagline: string;
  phone: string;
  location: string;
  github: string;
  linkedin: string;
  years_experience: number;
  clients_satisfied: number;
}

export type ProjectStatus = "active" | "in_progress" | "completed";

/** Websites/web-apps vs mobile apps — drives the Web / App tabs everywhere. */
export type ProjectType = "web" | "app";

export interface Project {
  id: number;
  title: string;
  description: string;
  project_type: ProjectType;
  status: ProjectStatus;
  tech_stack: string;
  thumbnail: string | null;
  zip_file: string | null;
  live_url: string;
  repo_url: string;
  order: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectFolder {
  id: number;
  project: number;
  name: string;
  parent: number | null;
  files?: ProjectFile[];
}

export interface ProjectFile {
  id: number;
  project: number;
  folder: number | null;
  filename: string;
  content: string;
  language: string;
  is_binary: boolean;
  uploaded_file: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectDetail extends Project {
  folders: ProjectFolder[];
  files: ProjectFile[];
}

export interface Certificate {
  id: number;
  title: string;
  description: string;
  date: string;
  image: string;
  order: number;
}

/** A question in the home page accordion. Managed from the admin. */
export interface Faq {
  id: number;
  question: string;
  answer: string;
  order: number;
  is_active: boolean;
  created_at?: string;
}

/** Result of submitting the public contact form. */
export interface ContactResult {
  detail: string;
  whatsapp_sent: boolean;
  whatsapp_link: string;
}

export interface Resume {
  id: number;
  title: string;
  file: string;
  is_primary: boolean;
  uploaded_at: string;
}

export interface PersonalDocument {
  id: number;
  title: string;
  description: string;
  file: string;
  file_url: string | null;
  preview_url: string | null;
  file_type: "image" | "pdf" | "other";
  order: number;
  uploaded_at: string;
}

export interface NoteFolder {
  id: number;
  name: string;
  parent: number | null;
  created_at: string;
  notes?: Note[];
}

export interface Note {
  id: number;
  folder: number | null;
  title: string;
  file: string | null;
  content: string;
  created_at: string;
}

export interface SocialLink {
  id: number;
  platform: string;
  url: string;
  icon: string;
  order: number;
}

export interface Experience {
  id: number;
  company: string;
  role: string;
  /** Sentinel for create/update payloads before a date has been chosen. */
  start_date: string | null;
  end_date: string | null;
  is_current: boolean;
  description: string;
  order: number;
}

export type EducationLevel =
  | "graduation"
  | "class12"
  | "class10"
  | "diploma"
  | "postgraduation"
  | "other";

/** One qualification (B.Tech, Class XII, Class X, ...). Mirrors the Django model. */
export interface Education {
  id: number;
  level: EducationLevel;
  level_display: string;
  degree: string;
  institute: string;
  board: string;
  location: string;
  start_year: string;
  end_year: string;
  score: string;
  description: string;
  order: number;
}

export type SkillCategory =
  | "language"
  | "frontend"
  | "backend"
  | "database"
  | "tool"
  | "other";

export interface Skill {
  id: number;
  name: string;
  category: SkillCategory;
  icon: string;
  proficiency: number;
  order: number;
}

export interface SiteContentItem {
  id: number;
  page: string;
  key: string;
  value: string;
}

export interface TeamMember {
  id: number;
  email: string;
  full_name: string;
  role: UserRole;
  user_id: number;
}

/* ---------------- Dashboard ---------------- */

export interface ActivityChange {
  field: string;
  old: string | null;
  new: string | null;
}

export interface ActivityEntry {
  type: string;
  action: "added" | "updated" | "deleted";
  label: string;
  detail: string;
  changes: ActivityChange[];
  actor: string;
  timestamp: string;
  relative: string;
}

export interface DashboardStats {
  total_projects: number;
  total_web_projects?: number;
  total_app_projects?: number;
  active_projects: number;
  in_progress_projects: number;
  completed_projects: number;
  total_files: number;
  by_status: { status: string; count: number }[];
  total_notes: number;
  total_note_folders: number;
  total_links: number;
  total_skills: number;
  total_certificates: number;
  total_resumes: number;
  total_experience: number;
  total_accounts: number;
  total_viewers: number;
  total_admins: number;
  projects_missing_zip: number;
  projects_missing_thumb: number;
  recent_activity: ActivityEntry[];
  top_projects: {
    id: number;
    title: string;
    files: number;
    status: string;
    has_zip: boolean;
  }[];
  tech_stack: { name: string; count: number }[];
  skills_by_category: { name: string; count: number }[];
  completion_rate: number;
}

/* ---------------- Chat ---------------- */

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

/* ---------------- Generic ---------------- */

export interface Paginated<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}
