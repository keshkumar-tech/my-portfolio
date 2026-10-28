import { CHAT_TIMEOUT_MS, http } from "./client";
import type {
  ActivityEntry,
  Certificate,
  ContactResult,
  DashboardStats,
  Faq,
  Education,
  Experience,
  Note,
  NoteFolder,
  PersonalDocument,
  Profile,
  Project,
  ProjectDetail,
  ProjectFile,
  ProjectFolder,
  Resume,
  SiteContentItem,
  Skill,
  SocialLink,
  TeamMember,
} from "../types";

/**
 * Every wrapper below mirrors an existing DRF route exactly — same path,
 * same method, same payload keys, same query params. Nothing here changes
 * the backend contract; this is purely a typed client.
 */

/* ---------------- Dashboard ---------------- */

export const dashboardApi = {
  stats: () => http.get<DashboardStats>("/dashboard/stats/"),
};

/* ---------------- Projects ---------------- */

export const projectsApi = {
  list: (params?: { status?: string; search?: string }) =>
    http.get<Project[]>("/projects/", params),

  get: (id: number | string) => http.get<ProjectDetail>(`/projects/${id}/`),

  create: (body: Partial<Project> | FormData) =>
    http.post<Project>("/projects/", body),

  update: (id: number | string, body: Partial<Project> | FormData) =>
    http.patch<Project>(`/projects/${id}/`, body),

  remove: (id: number | string) => http.delete<void>(`/projects/${id}/`),

  /** POST /projects/:id/extract_zip/ — expands an uploaded ZIP into files/folders. */
  extractZip: (id: number | string) =>
    http.post<{ detail: string; files_count: number }>(
      `/projects/${id}/extract_zip/`,
    ),
};

/* ---------------- Project folders & files ---------------- */

export const projectFoldersApi = {
  list: (projectId?: number) =>
    http.get<ProjectFolder[]>(
      "/project-folders/",
      projectId ? { project: projectId } : undefined,
    ),
  create: (body: Partial<ProjectFolder>) =>
    http.post<ProjectFolder>("/project-folders/", body),
  update: (id: number, body: Partial<ProjectFolder>) =>
    http.patch<ProjectFolder>(`/project-folders/${id}/`, body),
  remove: (id: number) => http.delete<void>(`/project-folders/${id}/`),
};

export const projectFilesApi = {
  list: (projectId?: number) =>
    http.get<ProjectFile[]>(
      "/project-files/",
      projectId ? { project: projectId } : undefined,
    ),
  get: (id: number) => http.get<ProjectFile>(`/project-files/${id}/`),
  create: (body: Partial<ProjectFile> | FormData) =>
    http.post<ProjectFile>("/project-files/", body),
  update: (id: number, body: Partial<ProjectFile>) =>
    http.patch<ProjectFile>(`/project-files/${id}/`, body),
  remove: (id: number) => http.delete<void>(`/project-files/${id}/`),
};

/* ---------------- Certificates ---------------- */

export const certificatesApi = {
  list: () => http.get<Certificate[]>("/certificates/"),
  create: (body: FormData) => http.post<Certificate>("/certificates/", body),
  update: (id: number, body: FormData) =>
    http.patch<Certificate>(`/certificates/${id}/`, body),
  remove: (id: number) => http.delete<void>(`/certificates/${id}/`),
};

/* ---------------- FAQs ---------------- */

/** Hugs the same contract as the web: `all=1` returns hidden ones too (admin). */
export const faqsApi = {
  list: (all = false) =>
    http.get<Faq[]>(all ? "/faqs/?all=1" : "/faqs/"),
  create: (body: Partial<Faq>) => http.post<Faq>("/faqs/", body),
  update: (id: number, body: Partial<Faq>) =>
    http.patch<Faq>(`/faqs/${id}/`, body),
  remove: (id: number) => http.delete<void>(`/faqs/${id}/`),
};

/* ---------------- Contact ---------------- */

export const contactApi = {
  /**
   * Stores the message and mirrors it to the owner's WhatsApp. The visitor's
   * phone number (not an email) is what the owner replies to.
   */
  send: (body: { name: string; phone: string; message: string }) =>
    http.post<ContactResult>("/contact/", body),
};

/* ---------------- Resumes ---------------- */

export const resumesApi = {
  list: () => http.get<Resume[]>("/resumes/"),
  create: (body: FormData) => http.post<Resume>("/resumes/", body),
  update: (id: number, body: FormData | Partial<Resume>) =>
    http.patch<Resume>(`/resumes/${id}/`, body),
  remove: (id: number) => http.delete<void>(`/resumes/${id}/`),
};

/* ---------------- Personal documents (admin only) ---------------- */

export const documentsApi = {
  list: () => http.get<PersonalDocument[]>("/documents/"),
  create: (body: FormData) => http.post<PersonalDocument>("/documents/", body),
  update: (id: number, body: FormData) =>
    http.patch<PersonalDocument>(`/documents/${id}/`, body),
  remove: (id: number) => http.delete<void>(`/documents/${id}/`),
};

/* ---------------- Notes & folders ---------------- */

export const noteFoldersApi = {
  list: (parent?: number | "null") =>
    http.get<NoteFolder[]>(
      "/note-folders/",
      parent !== undefined ? { parent } : undefined,
    ),
  create: (body: Partial<NoteFolder>) =>
    http.post<NoteFolder>("/note-folders/", body),
  update: (id: number, body: Partial<NoteFolder>) =>
    http.patch<NoteFolder>(`/note-folders/${id}/`, body),
  remove: (id: number) => http.delete<void>(`/note-folders/${id}/`),
};

export const notesApi = {
  list: (folder?: number | "null") =>
    http.get<Note[]>("/notes/", folder !== undefined ? { folder } : undefined),
  create: (body: FormData | Partial<Note>) => http.post<Note>("/notes/", body),
  update: (id: number, body: FormData | Partial<Note>) =>
    http.patch<Note>(`/notes/${id}/`, body),
  remove: (id: number) => http.delete<void>(`/notes/${id}/`),
  /** POST /notes/:id/extract_zip/ — expands an uploaded ZIP into folders/notes. */
  extractZip: (id: number) =>
    http.post<{ detail: string; files_count: number }>(
      `/notes/${id}/extract_zip/`,
    ),
};

/* ---------------- Social links ---------------- */

export const linksApi = {
  list: () => http.get<SocialLink[]>("/links/"),
  create: (body: Partial<SocialLink>) => http.post<SocialLink>("/links/", body),
  update: (id: number, body: Partial<SocialLink>) =>
    http.patch<SocialLink>(`/links/${id}/`, body),
  remove: (id: number) => http.delete<void>(`/links/${id}/`),
};

/* ---------------- Experience ---------------- */

export const experienceApi = {
  list: () => http.get<Experience[]>("/experience/"),
  create: (body: Partial<Experience>) =>
    http.post<Experience>("/experience/", body),
  update: (id: number, body: Partial<Experience>) =>
    http.patch<Experience>(`/experience/${id}/`, body),
  remove: (id: number) => http.delete<void>(`/experience/${id}/`),
};

/* ---------------- Education ---------------- */

export const educationApi = {
  list: () => http.get<Education[]>("/education/"),
  create: (body: Partial<Education>) =>
    http.post<Education>("/education/", body),
  update: (id: number, body: Partial<Education>) =>
    http.patch<Education>(`/education/${id}/`, body),
  remove: (id: number) => http.delete<void>(`/education/${id}/`),
};

/* ---------------- Skills ---------------- */

export const skillsApi = {
  list: () => http.get<Skill[]>("/skills/"),
  create: (body: Partial<Skill>) => http.post<Skill>("/skills/", body),
  update: (id: number, body: Partial<Skill>) =>
    http.patch<Skill>(`/skills/${id}/`, body),
  remove: (id: number) => http.delete<void>(`/skills/${id}/`),
};

/* ---------------- Site content ---------------- */

export const siteContentApi = {
  list: (page?: string) =>
    http.get<SiteContentItem[]>("/site-content/", page ? { page } : undefined),
  create: (body: Partial<SiteContentItem>) =>
    http.post<SiteContentItem>("/site-content/", body),
  update: (id: number, body: Partial<SiteContentItem>) =>
    http.patch<SiteContentItem>(`/site-content/${id}/`, body),
  remove: (id: number) => http.delete<void>(`/site-content/${id}/`),
};

/* ---------------- Profile ---------------- */

export const profileApi = {
  list: () => http.get<Profile[]>("/profile/"),
  /** The public site reads the first profile row (same as the web app). */
  async primary(): Promise<Profile | null> {
    const rows = await http.get<Profile[]>("/profile/");
    return rows?.[0] ?? null;
  },
  update: (id: number, body: FormData | Partial<Profile>) =>
    http.patch<Profile>(`/profile/${id}/`, body),
  changePassword: (current: string, next: string) =>
    http.post<void>("/auth/change-password/", { current_password: current, new_password: next }),
};

/* ---------------- Team / Manage Access (admin only) ---------------- */

export const teamApi = {
  list: () => http.get<TeamMember[]>("/team/"),
  create: (body: {
    email: string;
    password: string;
    full_name: string;
    role: string;
  }) => http.post<TeamMember>("/team/", body),
  remove: (userId: number) =>
    http.delete<{ detail: string }>(`/team/${userId}/`),
};

/* ---------------- AI chat ---------------- */

export const chatApi = {
  // Slow on purpose: the AI has to be given room to answer. See
  // CHAT_TIMEOUT_MS in client.ts for why the 30s default is not enough.
  send: (message: string, history: { role: string; content: string }[]) =>
    http.post<{ reply: string }>(
      "/chat/",
      { message, history },
      { timeout: CHAT_TIMEOUT_MS },
    ),
};

/* ---------------- Activity log (read from dashboard payload) ---------------- */

export type { ActivityEntry };
