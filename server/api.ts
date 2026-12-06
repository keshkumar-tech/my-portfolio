import crypto from 'node:crypto';
import path from 'node:path';
import express, { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import AdmZip from 'adm-zip';
import {
  store,
  EDUCATION_LEVEL_LABELS,
  SKILL_CATEGORY_LABELS,
  hashPassword,
  verifyPassword,
  ProjectFolderRecord,
  NoteFolderRecord,
  UserRecord,
  ProfileRecord,
} from './store.ts';
import { generateChatReply } from './ai.ts';

const SECRET_KEY =
  process.env.SECRET_KEY || 'portfolio-dev-secret-key-change-in-production';

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 25 * 1024 * 1024 } });

interface TokenPayload {
  uid: number;
  type: 'access' | 'refresh';
  exp: number;
}

function signToken(uid: number, type: 'access' | 'refresh', ttlSeconds: number): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload: TokenPayload = {
    uid,
    type,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SECRET_KEY)
    .update(`${header}.${body}`)
    .digest('base64url');
  return `${header}.${body}.${sig}`;
}

function verifyToken(token: string, expectedType: 'access' | 'refresh'): TokenPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, body, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', SECRET_KEY)
      .update(`${header}.${body}`)
      .digest('base64url');
    if (sig !== expectedSig) return null;
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as TokenPayload;
    if (payload.type !== expectedType) return null;
    if (payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

interface AuthedRequest extends Request {
  authUser?: UserRecord;
  authProfile?: ProfileRecord;
}

function attachAuth(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization || '';
  const match = /^Bearer\s+(.+)$/i.exec(header);
  if (match) {
    const payload = verifyToken(match[1], 'access');
    if (payload) {
      const user = store.users.find((u) => u.id === payload.uid);
      if (user) {
        req.authUser = user;
        req.authProfile = store.profiles.find((p) => p.user === user.id);
      }
    }
  }
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser) {
    res.status(401).json({ detail: 'Authentication credentials were not provided.' });
    return;
  }
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser) {
    res.status(401).json({ detail: 'Authentication credentials were not provided.' });
    return;
  }
  if (!req.authProfile || req.authProfile.role !== 'admin') {
    res.status(403).json({ detail: 'Only admins can perform this action.' });
    return;
  }
  next();
}

function actorName(req: AuthedRequest): string {
  return req.authProfile?.full_name || req.authUser?.email || req.authUser?.username || 'System';
}

const LANGUAGE_MAP: Record<string, string> = {
  '.js': 'javascript', '.jsx': 'jsx', '.ts': 'typescript', '.tsx': 'tsx',
  '.py': 'python', '.html': 'markup', '.htm': 'markup', '.css': 'css',
  '.scss': 'scss', '.json': 'json', '.md': 'markdown', '.yml': 'yaml',
  '.yaml': 'yaml', '.xml': 'markup', '.sql': 'sql', '.sh': 'bash',
  '.php': 'php', '.java': 'java', '.c': 'c', '.cpp': 'cpp', '.txt': 'text',
  '.env': 'bash', '.gitignore': 'text', '.svg': 'markup',
};

const BINARY_EXTENSIONS = new Set([
  '.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.pdf', '.zip',
  '.woff', '.woff2', '.ttf', '.eot', '.mp4', '.mp3', '.exe', '.dll',
  '.so', '.pyc', '.class', '.jar', '.bin', '.db', '.sqlite3',
]);

function humanizeDelta(iso: string): string {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}

function serializeProfile(p: ProfileRecord) {
  const user = store.users.find((u) => u.id === p.user);
  return {
    ...p,
    email: user?.email || '',
  };
}

function serializeEducation(e: typeof store.education[number]) {
  return {
    ...e,
    level_display: EDUCATION_LEVEL_LABELS[e.level] || e.level,
  };
}

function serializeDocument(d: typeof store.documents[number], req: Request) {
  const lower = (d.file || '').toLowerCase();
  let file_type: 'image' | 'pdf' | 'other' = 'other';
  if (/\.(png|jpg|jpeg|gif|webp|bmp|svg|avif)$/.test(lower)) file_type = 'image';
  else if (lower.endsWith('.pdf')) file_type = 'pdf';
  const previewPath = d.file.replace('/media/', '/media/preview/');
  const origin = `${req.protocol}://${req.get('host')}`;
  return {
    ...d,
    file_url: `${origin}${d.file}`,
    preview_url: `${origin}${previewPath}`,
    file_type,
  };
}

function parseBool(v: unknown, fallback = false): boolean {
  if (typeof v === 'boolean') return v;
  if (typeof v === 'string') return ['true', '1', 'yes', 'on'].includes(v.toLowerCase());
  return fallback;
}

function stripCommonZipPrefix(names: string[]): string {
  const topLevels = new Set(names.filter((n) => n.includes('/')).map((n) => n.split('/')[0]));
  if (topLevels.size === 1 && names.every((n) => n.includes('/'))) {
    return `${Array.from(topLevels)[0]}/`;
  }
  return '';
}

export function createApiRouter(): express.Router {
  const router = express.Router();
  router.use(attachAuth);

  // ---------- AUTH ----------

  router.post('/auth/login/', (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const user = store.users.find((u) => u.email.toLowerCase() === email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(400).json({ detail: 'Invalid credentials' });
      return;
    }
    let profile = store.profiles.find((p) => p.user === user.id);
    if (!profile) {
      profile = {
        id: store.nextId('profile'),
        user: user.id,
        role: 'admin',
        full_name: user.username,
        avatar: null,
        tagline: '',
        phone: '',
        location: '',
        github: '',
        linkedin: '',
        years_experience: 0,
        clients_satisfied: 0,
      };
      store.profiles.push(profile);
    }
    res.json({
      access: signToken(user.id, 'access', 6 * 3600),
      refresh: signToken(user.id, 'refresh', 7 * 86400),
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        role: profile.role,
        full_name: profile.full_name,
      },
    });
  });

  router.post('/auth/refresh/', (req, res) => {
    const refresh = String(req.body?.refresh || '');
    const payload = verifyToken(refresh, 'refresh');
    if (!payload) {
      res.status(401).json({ detail: 'Token is invalid or expired' });
      return;
    }
    res.json({ access: signToken(payload.uid, 'access', 6 * 3600) });
  });

  router.post('/auth/forgot-password/', (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const user = store.users.find((u) => u.email.toLowerCase() === email);
    if (!user) {
      res.status(404).json({ detail: 'No account with this email' });
      return;
    }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    store.otps.push({ email: user.email, code, created_at: Date.now(), used: false });
    console.log(`[Password Reset OTP] ${user.email} -> ${code}`);
    res.json({ detail: 'Verification code sent to email' });
  });

  router.post('/auth/reset-password/', (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const code = String(req.body?.code || '').trim();
    const newPassword = String(req.body?.new_password || '');
    const otp = [...store.otps]
      .reverse()
      .find((o) => o.email.toLowerCase() === email && o.code === code && !o.used);
    if (!otp) {
      res.status(400).json({ detail: 'Invalid code' });
      return;
    }
    if (Date.now() - otp.created_at > 10 * 60 * 1000) {
      res.status(400).json({ detail: 'Code expired' });
      return;
    }
    const user = store.users.find((u) => u.email.toLowerCase() === email);
    if (!user) {
      res.status(404).json({ detail: 'No such user' });
      return;
    }
    user.passwordHash = hashPassword(newPassword);
    otp.used = true;
    res.json({ detail: 'Password reset successful' });
  });

  router.get('/auth/me/', requireAuth, (req: AuthedRequest, res) => {
    let profile = store.profiles.find((p) => p.user === req.authUser!.id);
    if (!profile) {
      profile = store.profiles[0];
    }
    res.json(serializeProfile(profile));
  });

  router.post('/auth/change-password/', requireAdmin, (req: AuthedRequest, res) => {
    const currentPassword = String(req.body?.current_password || '');
    const newPassword = String(req.body?.new_password || '');
    if (newPassword.length < 6) {
      res.status(400).json({ detail: 'New password must be at least 6 characters' });
      return;
    }
    if (!verifyPassword(currentPassword, req.authUser!.passwordHash)) {
      res.status(400).json({ detail: 'Current password is incorrect' });
      return;
    }
    req.authUser!.passwordHash = hashPassword(newPassword);
    res.json({ detail: 'Password updated successfully' });
  });

  // ---------- TEAM / ACCESS MANAGEMENT ----------

  router.get('/team/', requireAdmin, (_req, res) => {
    res.json(
      store.profiles.map((p) => {
        const u = store.users.find((usr) => usr.id === p.user);
        return {
          id: p.id,
          email: u?.email || '',
          full_name: p.full_name,
          role: p.role,
          user_id: p.user,
        };
      }),
    );
  });

  router.post('/team/', requireAdmin, (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const fullName = String(req.body?.full_name || '');
    const role: 'admin' | 'viewer' = req.body?.role === 'admin' ? 'admin' : 'viewer';
    if (!email || !password) {
      res.status(400).json({ detail: 'Email and password are required' });
      return;
    }
    if (store.users.some((u) => u.email.toLowerCase() === email)) {
      res.status(400).json({ detail: 'An account with this email already exists' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ detail: 'Password must be at least 6 characters' });
      return;
    }
    const user: UserRecord = {
      id: store.nextId('user'),
      username: `${email.split('@')[0]}_${Math.floor(1000 + Math.random() * 9000)}`,
      email,
      passwordHash: hashPassword(password),
    };
    store.users.push(user);
    const profile: ProfileRecord = {
      id: store.nextId('profile'),
      user: user.id,
      role,
      full_name: fullName,
      avatar: null,
      tagline: '',
      phone: '',
      location: '',
      github: '',
      linkedin: '',
      years_experience: 0,
      clients_satisfied: 0,
    };
    store.profiles.push(profile);
    res.status(201).json({
      id: profile.id,
      email,
      full_name: fullName,
      role,
      user_id: user.id,
    });
  });

  router.delete('/team/:userId/', requireAdmin, (req: AuthedRequest, res) => {
    const userId = Number(req.params.userId);
    if (req.authUser!.id === userId) {
      res.status(400).json({ detail: "You can't remove your own account." });
      return;
    }
    const idx = store.users.findIndex((u) => u.id === userId);
    if (idx === -1) {
      res.status(404).json({ detail: 'User not found' });
      return;
    }
    store.users.splice(idx, 1);
    store.profiles = store.profiles.filter((p) => p.user !== userId);
    res.json({ detail: 'Account removed' });
  });

  // ---------- CHAT & CONTACT ----------

  router.post('/chat/', async (req, res) => {
    const message = String(req.body?.message || '').trim();
    const history = Array.isArray(req.body?.history) ? req.body.history : [];
    if (!message) {
      res.status(400).json({ detail: 'Message is required' });
      return;
    }
    if (message.length > 1000) {
      res.status(400).json({ detail: 'Message is too long' });
      return;
    }
    const reply = await generateChatReply(message, history);
    res.json({ reply });
  });

  router.post('/contact/', async (req, res) => {
    const name = String(req.body?.name || '').trim();
    const phone = String(req.body?.phone || '').trim();
    const message = String(req.body?.message || '').trim();
    if (!name || !phone || !message) {
      res.status(400).json({ detail: 'Name, phone number and message are all required.' });
      return;
    }
    if (message.length > 4000) {
      res.status(400).json({ detail: 'That message is too long (4000 characters max).' });
      return;
    }

    const record = {
      id: store.nextId('contact'),
      name,
      phone,
      email: '',
      message,
      whatsapp_sent: false,
      whatsapp_error: '',
      created_at: new Date().toISOString(),
    };
    store.contactMessages.unshift(record);

    const text = `New portfolio enquiry\n\nName: ${name}\nPhone: ${phone}\n\n${message}`;
    const number = process.env.WHATSAPP_NUMBER || '919569648077';
    const apikey = (process.env.WHATSAPP_CALLMEBOT_APIKEY || '').trim();

    if (apikey && number) {
      try {
        const url = new URL('https://api.callmebot.com/whatsapp.php');
        url.searchParams.set('phone', '+' + number.replace(/^\+/, ''));
        url.searchParams.set('text', text);
        url.searchParams.set('apikey', apikey);
        const resp = await fetch(url, { signal: AbortSignal.timeout(10000) });
        const body = (await resp.text()).toLowerCase();
        if (resp.ok && !['error', 'invalid', 'not allowed', 'exceeded'].some((b) => body.includes(b))) {
          record.whatsapp_sent = true;
        } else {
          record.whatsapp_error = body.slice(0, 200);
        }
      } catch (err) {
        record.whatsapp_error = String(err).slice(0, 200);
      }
    }

    const wa_link = number ? `https://wa.me/${number}?text=${encodeURIComponent(text)}` : '';
    res.status(201).json({
      detail: 'Thanks! Your message has been received.',
      whatsapp_sent: record.whatsapp_sent,
      whatsapp_link: wa_link,
    });
  });

  // ---------- DASHBOARD STATS ----------

  router.get('/dashboard/stats/', (_req, res) => {
    const total_projects = store.projects.length;
    const active_projects = store.projects.filter((p) => p.status === 'active').length;
    const in_progress_projects = store.projects.filter((p) => p.status === 'in_progress').length;
    const completed_projects = store.projects.filter((p) => p.status === 'completed').length;
    const total_web_projects = store.projects.filter((p) => p.project_type === 'web').length;
    const total_app_projects = store.projects.filter((p) => p.project_type === 'app').length;

    const techCounts: Record<string, number> = {};
    for (const p of store.projects) {
      for (const raw of (p.tech_stack || '').split(',')) {
        const tech = raw.trim();
        if (tech) techCounts[tech] = (techCounts[tech] || 0) + 1;
      }
    }
    const tech_stack = Object.entries(techCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    const skillCats: Record<string, number> = {};
    for (const s of store.skills) {
      const label = SKILL_CATEGORY_LABELS[s.category] || s.category;
      skillCats[label] = (skillCats[label] || 0) + 1;
    }
    const skills_by_category = Object.entries(skillCats)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);

    const top_projects = store.projects
      .map((p) => ({
        id: p.id,
        title: p.title,
        files: store.projectFiles.filter((f) => f.project === p.id).length,
        status: p.status === 'in_progress' ? 'In Progress' : p.status === 'completed' ? 'Completed' : 'Active',
        project_type: p.project_type === 'app' ? 'App Project' : 'Web Project',
        has_zip: Boolean(p.zip_file),
      }))
      .sort((a, b) => b.files - a.files)
      .slice(0, 6);

    const recent_activity = store.activityLogs.slice(0, 60).map((log) => ({
      type: log.model_name,
      action: log.action,
      label: log.label,
      detail: log.detail,
      changes: log.changes,
      actor: log.actor,
      timestamp: log.created_at,
      relative: humanizeDelta(log.created_at),
    }));

    res.json({
      total_projects,
      total_web_projects,
      total_app_projects,
      active_projects,
      in_progress_projects,
      completed_projects,
      total_files: store.projectFiles.length,
      by_status: [
        { status: 'Active', count: active_projects },
        { status: 'In Progress', count: in_progress_projects },
        { status: 'Completed', count: completed_projects },
      ],
      total_notes: store.notes.length,
      total_faqs: store.faqs.length,
      faqs_hidden: store.faqs.filter((f) => !f.is_active).length,
      total_messages: store.contactMessages.length,
      total_note_folders: store.noteFolders.length,
      total_links: store.links.length,
      total_skills: store.skills.length,
      total_certificates: store.certificates.length,
      total_resumes: store.resumes.length,
      total_experience: store.experience.length,
      total_accounts: store.profiles.length,
      total_viewers: store.profiles.filter((p) => p.role === 'viewer').length,
      total_admins: store.profiles.filter((p) => p.role === 'admin').length,
      projects_missing_zip: store.projects.filter((p) => !p.zip_file).length,
      projects_missing_thumb: store.projects.filter((p) => !p.thumbnail).length,
      recent_activity,
      top_projects,
      tech_stack,
      skills_by_category,
      completion_rate: total_projects ? Math.round((completed_projects / total_projects) * 100) : 0,
    });
  });

  // ---------- PROJECTS ----------

  router.get('/projects/', (req, res) => {
    let list = [...store.projects].sort((a, b) => a.order - b.order);
    const type = req.query.type;
    if (type === 'web' || type === 'app') {
      list = list.filter((p) => p.project_type === type);
    }
    res.json(list);
  });

  router.get('/projects/:id/', (req, res) => {
    const id = Number(req.params.id);
    const project = store.projects.find((p) => p.id === id);
    if (!project) {
      res.status(404).json({ detail: 'Not found' });
      return;
    }
    const folders = store.projectFolders.filter((f) => f.project === id);
    const files = store.projectFiles.filter((f) => f.project === id);
    res.json({ ...project, folders, files });
  });

  const projectUpload = upload.fields([
    { name: 'thumbnail', maxCount: 1 },
    { name: 'zip_file', maxCount: 1 },
  ]);

  router.post('/projects/', requireAdmin, projectUpload, (req: AuthedRequest, res) => {
    const filesMap = (req.files as Record<string, Express.Multer.File[]>) || {};
    const thumb = filesMap.thumbnail?.[0];
    const zip = filesMap.zip_file?.[0];
    const now = new Date().toISOString();
    const id = store.nextId('project');
    const item = {
      id,
      title: String(req.body?.title || 'Untitled Project'),
      description: String(req.body?.description || ''),
      project_type: (req.body?.project_type === 'app' ? 'app' : 'web') as 'web' | 'app',
      status: (['active', 'in_progress', 'completed'].includes(req.body?.status)
        ? req.body.status
        : 'active') as 'active' | 'in_progress' | 'completed',
      tech_stack: String(req.body?.tech_stack || ''),
      thumbnail: thumb
        ? store.saveMedia(`projects/thumbnails/${id}_${thumb.originalname}`, thumb.buffer, thumb.mimetype, thumb.originalname)
        : null,
      zip_file: zip
        ? store.saveMedia(`projects/zips/${id}_${zip.originalname}`, zip.buffer, zip.mimetype, zip.originalname)
        : null,
      live_url: String(req.body?.live_url || ''),
      repo_url: String(req.body?.repo_url || ''),
      order: Number(req.body?.order || 0),
      created_at: now,
      updated_at: now,
    };
    store.projects.push(item);
    store.logActivity({
      action: 'added',
      model_name: 'project',
      object_id: String(id),
      label: item.title,
      detail: `Added · ${item.project_type} · ${item.status}`,
      changes: [],
      actor: actorName(req),
    });
    res.status(201).json(item);
  });

  router.patch('/projects/:id/', requireAdmin, projectUpload, (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const item = store.projects.find((p) => p.id === id);
    if (!item) {
      res.status(404).json({ detail: 'Not found' });
      return;
    }
    const filesMap = (req.files as Record<string, Express.Multer.File[]>) || {};
    const thumb = filesMap.thumbnail?.[0];
    const zip = filesMap.zip_file?.[0];
    if (req.body?.title !== undefined) item.title = String(req.body.title);
    if (req.body?.description !== undefined) item.description = String(req.body.description);
    if (req.body?.project_type === 'web' || req.body?.project_type === 'app') item.project_type = req.body.project_type;
    if (['active', 'in_progress', 'completed'].includes(req.body?.status)) item.status = req.body.status;
    if (req.body?.tech_stack !== undefined) item.tech_stack = String(req.body.tech_stack);
    if (req.body?.live_url !== undefined) item.live_url = String(req.body.live_url);
    if (req.body?.repo_url !== undefined) item.repo_url = String(req.body.repo_url);
    if (req.body?.order !== undefined) item.order = Number(req.body.order);
    if (thumb) {
      item.thumbnail = store.saveMedia(`projects/thumbnails/${id}_${thumb.originalname}`, thumb.buffer, thumb.mimetype, thumb.originalname);
    }
    if (zip) {
      item.zip_file = store.saveMedia(`projects/zips/${id}_${zip.originalname}`, zip.buffer, zip.mimetype, zip.originalname);
    }
    item.updated_at = new Date().toISOString();
    store.logActivity({
      action: 'updated',
      model_name: 'project',
      object_id: String(id),
      label: item.title,
      detail: 'Updated project',
      changes: [],
      actor: actorName(req),
    });
    res.json(item);
  });

  router.delete('/projects/:id/', requireAdmin, (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const idx = store.projects.findIndex((p) => p.id === id);
    if (idx === -1) {
      res.status(404).json({ detail: 'Not found' });
      return;
    }
    const [removed] = store.projects.splice(idx, 1);
    store.projectFolders = store.projectFolders.filter((f) => f.project !== id);
    store.projectFiles = store.projectFiles.filter((f) => f.project !== id);
    store.logActivity({
      action: 'deleted',
      model_name: 'project',
      object_id: String(id),
      label: removed.title,
      detail: 'Removed project',
      changes: [],
      actor: actorName(req),
    });
    res.status(204).end();
  });

  router.post('/projects/:id/extract_zip/', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const project = store.projects.find((p) => p.id === id);
    if (!project) {
      res.status(404).json({ detail: 'Not found' });
      return;
    }
    if (!project.zip_file) {
      res.status(400).json({ detail: 'No zip file uploaded for this project' });
      return;
    }
    const mediaKey = project.zip_file.replace(/^\/media\//, '');
    const media = store.media.get(mediaKey);
    if (!media) {
      res.status(400).json({ detail: 'ZIP file not found in storage' });
      return;
    }

    store.projectFiles = store.projectFiles.filter((f) => f.project !== id);
    store.projectFolders = store.projectFolders.filter((f) => f.project !== id);

    const zip = new AdmZip(media.buffer);
    const entries = zip.getEntries().filter((e) => !e.isDirectory);
    const names = entries.map((e) => e.entryName);
    const prefix = stripCommonZipPrefix(names);
    const folderCache = new Map<string, ProjectFolderRecord>();

    const getFolder = (relPath: string): number | null => {
      if (!relPath || relPath === '.') return null;
      const existing = folderCache.get(relPath);
      if (existing) return existing.id;
      const slashIdx = relPath.lastIndexOf('/');
      const parentPath = slashIdx >= 0 ? relPath.slice(0, slashIdx) : '';
      const name = slashIdx >= 0 ? relPath.slice(slashIdx + 1) : relPath;
      const parentId = parentPath ? getFolder(parentPath) : null;
      const folder: ProjectFolderRecord = {
        id: store.nextId('projectFolder'),
        project: id,
        name,
        parent: parentId,
      };
      store.projectFolders.push(folder);
      folderCache.set(relPath, folder);
      return folder.id;
    };

    let createdCount = 0;
    const now = new Date().toISOString();
    for (const entry of entries) {
      const rel = prefix && entry.entryName.startsWith(prefix)
        ? entry.entryName.slice(prefix.length)
        : entry.entryName;
      if (!rel || rel.startsWith('__MACOSX') || rel.includes('/.git/')) continue;
      const slashIdx = rel.lastIndexOf('/');
      const folderPath = slashIdx >= 0 ? rel.slice(0, slashIdx) : '';
      const filename = slashIdx >= 0 ? rel.slice(slashIdx + 1) : rel;
      const folderId = folderPath ? getFolder(folderPath) : null;
      const ext = path.extname(filename).toLowerCase();
      const raw = entry.getData();
      const isBinary = BINARY_EXTENSIONS.has(ext);
      const fileId = store.nextId('projectFile');

      if (isBinary) {
        const uploaded_file = store.saveMedia(
          `projects/files/${id}_${fileId}_${filename}`,
          raw,
          'application/octet-stream',
          filename,
        );
        store.projectFiles.push({
          id: fileId,
          project: id,
          folder: folderId,
          filename,
          content: '',
          language: LANGUAGE_MAP[ext] || 'text',
          is_binary: true,
          uploaded_file,
          created_at: now,
          updated_at: now,
        });
      } else {
        store.projectFiles.push({
          id: fileId,
          project: id,
          folder: folderId,
          filename,
          content: raw.toString('utf8'),
          language: LANGUAGE_MAP[ext] || 'text',
          is_binary: false,
          uploaded_file: null,
          created_at: now,
          updated_at: now,
        });
      }
      createdCount += 1;
    }

    res.json({ detail: `Extracted ${createdCount} files`, files_count: createdCount });
  });

  // ---------- PROJECT FOLDERS & FILES ----------

  router.get('/project-folders/', (req, res) => {
    const pid = req.query.project ? Number(req.query.project) : null;
    const list = pid ? store.projectFolders.filter((f) => f.project === pid) : store.projectFolders;
    res.json(list);
  });

  router.post('/project-folders/', requireAdmin, (req, res) => {
    const item: ProjectFolderRecord = {
      id: store.nextId('projectFolder'),
      project: Number(req.body?.project),
      name: String(req.body?.name || 'folder'),
      parent: req.body?.parent ? Number(req.body.parent) : null,
    };
    store.projectFolders.push(item);
    res.status(201).json(item);
  });

  router.delete('/project-folders/:id/', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    store.projectFolders = store.projectFolders.filter((f) => f.id !== id);
    store.projectFiles = store.projectFiles.filter((f) => f.folder !== id);
    res.status(204).end();
  });

  router.get('/project-files/', (req, res) => {
    const pid = req.query.project ? Number(req.query.project) : null;
    const list = pid ? store.projectFiles.filter((f) => f.project === pid) : store.projectFiles;
    res.json(list);
  });

  router.post('/project-files/', requireAdmin, (req: AuthedRequest, res) => {
    const now = new Date().toISOString();
    const filename = String(req.body?.filename || 'untitled.txt');
    const ext = path.extname(filename).toLowerCase();
    const item = {
      id: store.nextId('projectFile'),
      project: Number(req.body?.project),
      folder: req.body?.folder ? Number(req.body.folder) : null,
      filename,
      content: String(req.body?.content || ''),
      language: String(req.body?.language || LANGUAGE_MAP[ext] || 'text'),
      is_binary: Boolean(req.body?.is_binary),
      uploaded_file: null,
      created_at: now,
      updated_at: now,
    };
    store.projectFiles.push(item);
    store.logActivity({
      action: 'added',
      model_name: 'file',
      object_id: String(item.id),
      label: item.filename,
      detail: 'Added code file',
      changes: [],
      actor: actorName(req),
    });
    res.status(201).json(item);
  });

  router.patch('/project-files/:id/', requireAdmin, (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const item = store.projectFiles.find((f) => f.id === id);
    if (!item) {
      res.status(404).json({ detail: 'Not found' });
      return;
    }
    if (req.body?.content !== undefined) item.content = String(req.body.content);
    if (req.body?.filename !== undefined) item.filename = String(req.body.filename);
    if (req.body?.language !== undefined) item.language = String(req.body.language);
    item.updated_at = new Date().toISOString();
    store.logActivity({
      action: 'updated',
      model_name: 'file',
      object_id: String(id),
      label: item.filename,
      detail: 'Edited file content',
      changes: [],
      actor: actorName(req),
    });
    res.json(item);
  });

  router.delete('/project-files/:id/', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    store.projectFiles = store.projectFiles.filter((f) => f.id !== id);
    res.status(204).end();
  });

  // ---------- FAQs ----------

  router.get('/faqs/', (req, res) => {
    const showAll = Boolean(req.query.all);
    const list = store.faqs
      .filter((f) => showAll || f.is_active)
      .sort((a, b) => a.order - b.order || a.id - b.id);
    res.json(list);
  });

  router.post('/faqs/', requireAdmin, (req: AuthedRequest, res) => {
    const item = {
      id: store.nextId('faq'),
      question: String(req.body?.question || ''),
      answer: String(req.body?.answer || ''),
      order: Number(req.body?.order ?? store.faqs.length),
      is_active: req.body?.is_active !== undefined ? parseBool(req.body.is_active, true) : true,
      created_at: new Date().toISOString(),
    };
    store.faqs.push(item);
    store.logActivity({
      action: 'added',
      model_name: 'faq',
      object_id: String(item.id),
      label: item.question,
      detail: 'Added FAQ',
      changes: [],
      actor: actorName(req),
    });
    res.status(201).json(item);
  });

  router.patch('/faqs/:id/', requireAdmin, (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const item = store.faqs.find((f) => f.id === id);
    if (!item) {
      res.status(404).json({ detail: 'Not found' });
      return;
    }
    if (req.body?.question !== undefined) item.question = String(req.body.question);
    if (req.body?.answer !== undefined) item.answer = String(req.body.answer);
    if (req.body?.order !== undefined) item.order = Number(req.body.order);
    if (req.body?.is_active !== undefined) item.is_active = parseBool(req.body.is_active, item.is_active);
    store.logActivity({
      action: 'updated',
      model_name: 'faq',
      object_id: String(id),
      label: item.question,
      detail: 'Updated FAQ',
      changes: [],
      actor: actorName(req),
    });
    res.json(item);
  });

  router.delete('/faqs/:id/', requireAdmin, (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const idx = store.faqs.findIndex((f) => f.id === id);
    if (idx === -1) {
      res.status(404).json({ detail: 'Not found' });
      return;
    }
    const [removed] = store.faqs.splice(idx, 1);
    store.logActivity({
      action: 'deleted',
      model_name: 'faq',
      object_id: String(id),
      label: removed.question,
      detail: 'Deleted FAQ',
      changes: [],
      actor: actorName(req),
    });
    res.status(204).end();
  });

  // ---------- CERTIFICATES ----------

  router.get('/certificates/', (_req, res) => {
    res.json([...store.certificates].sort((a, b) => a.order - b.order));
  });

  router.post('/certificates/', requireAdmin, upload.single('image'), (req: AuthedRequest, res) => {
    const id = store.nextId('certificate');
    const file = req.file;
    const item = {
      id,
      title: String(req.body?.title || ''),
      description: String(req.body?.description || ''),
      date: String(req.body?.date || new Date().toISOString().slice(0, 10)),
      image: file
        ? store.saveMedia(`certificates/${id}_${file.originalname}`, file.buffer, file.mimetype, file.originalname)
        : null,
      order: Number(req.body?.order ?? store.certificates.length),
    };
    store.certificates.push(item);
    store.logActivity({
      action: 'added',
      model_name: 'certificate',
      object_id: String(id),
      label: item.title,
      detail: 'Added certificate',
      changes: [],
      actor: actorName(req),
    });
    res.status(201).json(item);
  });

  router.patch('/certificates/:id/', requireAdmin, upload.single('image'), (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const item = store.certificates.find((c) => c.id === id);
    if (!item) {
      res.status(404).json({ detail: 'Not found' });
      return;
    }
    if (req.body?.title !== undefined) item.title = String(req.body.title);
    if (req.body?.description !== undefined) item.description = String(req.body.description);
    if (req.body?.date !== undefined) item.date = String(req.body.date);
    if (req.file) {
      item.image = store.saveMedia(`certificates/${id}_${req.file.originalname}`, req.file.buffer, req.file.mimetype, req.file.originalname);
    }
    store.logActivity({
      action: 'updated',
      model_name: 'certificate',
      object_id: String(id),
      label: item.title,
      detail: 'Updated certificate',
      changes: [],
      actor: actorName(req),
    });
    res.json(item);
  });

  router.delete('/certificates/:id/', requireAdmin, (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const idx = store.certificates.findIndex((c) => c.id === id);
    if (idx === -1) {
      res.status(404).json({ detail: 'Not found' });
      return;
    }
    const [removed] = store.certificates.splice(idx, 1);
    store.logActivity({
      action: 'deleted',
      model_name: 'certificate',
      object_id: String(id),
      label: removed.title,
      detail: 'Removed certificate',
      changes: [],
      actor: actorName(req),
    });
    res.status(204).end();
  });

  // ---------- RESUMES ----------

  router.get('/resumes/', (_req, res) => {
    res.json(store.resumes);
  });

  router.post('/resumes/', requireAdmin, upload.single('file'), (req: AuthedRequest, res) => {
    const id = store.nextId('resume');
    const file = req.file;
    if (!file) {
      res.status(400).json({ detail: 'File is required' });
      return;
    }
    const isPrimary = parseBool(req.body?.is_primary, store.resumes.length === 0);
    if (isPrimary) {
      store.resumes.forEach((r) => {
        r.is_primary = false;
      });
    }
    const item = {
      id,
      title: String(req.body?.title || file.originalname),
      file: store.saveMedia(`resumes/${id}_${file.originalname}`, file.buffer, file.mimetype, file.originalname),
      is_primary: isPrimary,
      uploaded_at: new Date().toISOString(),
    };
    store.resumes.push(item);
    store.logActivity({
      action: 'added',
      model_name: 'resume',
      object_id: String(id),
      label: item.title,
      detail: 'Uploaded resume',
      changes: [],
      actor: actorName(req),
    });
    res.status(201).json(item);
  });

  router.patch('/resumes/:id/', requireAdmin, (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const item = store.resumes.find((r) => r.id === id);
    if (!item) {
      res.status(404).json({ detail: 'Not found' });
      return;
    }
    if (req.body?.title !== undefined) item.title = String(req.body.title);
    if (req.body?.is_primary !== undefined) {
      const makePrimary = parseBool(req.body.is_primary, false);
      if (makePrimary) {
        store.resumes.forEach((r) => {
          r.is_primary = false;
        });
      }
      item.is_primary = makePrimary;
    }
    store.logActivity({
      action: 'updated',
      model_name: 'resume',
      object_id: String(id),
      label: item.title,
      detail: item.is_primary ? 'Set as primary resume' : 'Updated resume',
      changes: [],
      actor: actorName(req),
    });
    res.json(item);
  });

  router.delete('/resumes/:id/', requireAdmin, (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const idx = store.resumes.findIndex((r) => r.id === id);
    if (idx === -1) {
      res.status(404).json({ detail: 'Not found' });
      return;
    }
    const [removed] = store.resumes.splice(idx, 1);
    store.logActivity({
      action: 'deleted',
      model_name: 'resume',
      object_id: String(id),
      label: removed.title,
      detail: 'Deleted resume',
      changes: [],
      actor: actorName(req),
    });
    res.status(204).end();
  });

  // ---------- PERSONAL DOCUMENTS (ADMIN-ONLY READ & WRITE) ----------

  router.get('/documents/', requireAdmin, (req, res) => {
    const list = [...store.documents]
      .sort((a, b) => a.order - b.order)
      .map((d) => serializeDocument(d, req));
    res.json(list);
  });

  router.post('/documents/', requireAdmin, upload.single('file'), (req: AuthedRequest, res) => {
    const file = req.file;
    if (!file) {
      res.status(400).json({ file: ['A PDF or image file is required.'] });
      return;
    }
    const id = store.nextId('document');
    const item = {
      id,
      title: String(req.body?.title || file.originalname),
      description: String(req.body?.description || ''),
      file: store.saveMedia(`documents/${id}_${file.originalname}`, file.buffer, file.mimetype, file.originalname),
      order: Number(req.body?.order ?? store.documents.length),
      uploaded_at: new Date().toISOString(),
    };
    store.documents.push(item);
    store.logActivity({
      action: 'added',
      model_name: 'document',
      object_id: String(id),
      label: item.title,
      detail: `Document · ${item.description || 'uploaded'}`,
      changes: [],
      actor: actorName(req),
    });
    res.status(201).json(serializeDocument(item, req));
  });

  router.patch('/documents/:id/', requireAdmin, upload.single('file'), (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const item = store.documents.find((d) => d.id === id);
    if (!item) {
      res.status(404).json({ detail: 'Not found' });
      return;
    }
    if (req.body?.title !== undefined) item.title = String(req.body.title);
    if (req.body?.description !== undefined) item.description = String(req.body.description);
    if (req.file) {
      item.file = store.saveMedia(`documents/${id}_${req.file.originalname}`, req.file.buffer, req.file.mimetype, req.file.originalname);
    }
    store.logActivity({
      action: 'updated',
      model_name: 'document',
      object_id: String(id),
      label: item.title,
      detail: 'Document · edited',
      changes: [],
      actor: actorName(req),
    });
    res.json(serializeDocument(item, req));
  });

  router.delete('/documents/:id/', requireAdmin, (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const idx = store.documents.findIndex((d) => d.id === id);
    if (idx === -1) {
      res.status(404).json({ detail: 'Not found' });
      return;
    }
    const [removed] = store.documents.splice(idx, 1);
    store.logActivity({
      action: 'deleted',
      model_name: 'document',
      object_id: String(id),
      label: removed.title,
      detail: 'Deleted document',
      changes: [],
      actor: actorName(req),
    });
    res.status(204).end();
  });

  // ---------- NOTES & NOTE FOLDERS ----------

  router.get('/note-folders/', (req, res) => {
    const parent = req.query.parent;
    let list = store.noteFolders;
    if (parent === 'null') list = list.filter((f) => f.parent === null);
    else if (parent) list = list.filter((f) => f.parent === Number(parent));
    res.json(
      list.map((f) => ({
        ...f,
        note_count: store.notes.filter((n) => n.folder === f.id).length,
      })),
    );
  });

  router.post('/note-folders/', requireAdmin, (req: AuthedRequest, res) => {
    const item: NoteFolderRecord = {
      id: store.nextId('noteFolder'),
      name: String(req.body?.name || 'New Folder'),
      parent: req.body?.parent ? Number(req.body.parent) : null,
      created_at: new Date().toISOString(),
    };
    store.noteFolders.push(item);
    store.logActivity({
      action: 'added',
      model_name: 'note_folder',
      object_id: String(item.id),
      label: item.name,
      detail: 'Added note folder',
      changes: [],
      actor: actorName(req),
    });
    res.status(201).json({ ...item, note_count: 0 });
  });

  router.delete('/note-folders/:id/', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const toDelete = new Set<number>([id]);
    let changed = true;
    while (changed) {
      changed = false;
      for (const f of store.noteFolders) {
        if (f.parent !== null && toDelete.has(f.parent) && !toDelete.has(f.id)) {
          toDelete.add(f.id);
          changed = true;
        }
      }
    }
    store.noteFolders = store.noteFolders.filter((f) => !toDelete.has(f.id));
    store.notes = store.notes.filter((n) => n.folder === null || !toDelete.has(n.folder));
    res.status(204).end();
  });

  router.get('/notes/', (req, res) => {
    const folder = req.query.folder;
    let list = store.notes;
    if (folder === 'null') list = list.filter((n) => n.folder === null);
    else if (folder) list = list.filter((n) => n.folder === Number(folder));
    res.json(list);
  });

  router.get('/notes/:id/', (req, res) => {
    const note = store.notes.find((n) => n.id === Number(req.params.id));
    if (!note) {
      res.status(404).json({ detail: 'Not found' });
      return;
    }
    res.json(note);
  });

  router.post('/notes/', requireAdmin, upload.single('file'), (req: AuthedRequest, res) => {
    const id = store.nextId('note');
    const file = req.file;
    const title = String(req.body?.title || file?.originalname || 'Untitled.txt');
    let content = String(req.body?.content || '');
    let fileUrl: string | null = null;
    if (file) {
      fileUrl = store.saveMedia(`notes/${id}_${file.originalname}`, file.buffer, file.mimetype, file.originalname);
      const ext = path.extname(file.originalname).toLowerCase();
      if (!BINARY_EXTENSIONS.has(ext) && !content) {
        content = file.buffer.toString('utf8');
      }
    }
    const item = {
      id,
      folder: req.body?.folder ? Number(req.body.folder) : null,
      title,
      file: fileUrl,
      content,
      created_at: new Date().toISOString(),
    };
    store.notes.push(item);
    store.logActivity({
      action: 'added',
      model_name: 'note',
      object_id: String(id),
      label: item.title,
      detail: 'Added note',
      changes: [],
      actor: actorName(req),
    });
    res.status(201).json(item);
  });

  router.patch('/notes/:id/', requireAdmin, (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const item = store.notes.find((n) => n.id === id);
    if (!item) {
      res.status(404).json({ detail: 'Not found' });
      return;
    }
    if (req.body?.title !== undefined) item.title = String(req.body.title);
    if (req.body?.content !== undefined) {
      item.content = String(req.body.content);
      if (item.file) {
        const key = item.file.replace(/^\/media\//, '');
        const media = store.media.get(key);
        if (media) media.buffer = Buffer.from(item.content, 'utf8');
      }
    }
    store.logActivity({
      action: 'updated',
      model_name: 'note',
      object_id: String(id),
      label: item.title,
      detail: 'Edited note',
      changes: [],
      actor: actorName(req),
    });
    res.json(item);
  });

  router.delete('/notes/:id/', requireAdmin, (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const idx = store.notes.findIndex((n) => n.id === id);
    if (idx === -1) {
      res.status(404).json({ detail: 'Not found' });
      return;
    }
    const [removed] = store.notes.splice(idx, 1);
    store.logActivity({
      action: 'deleted',
      model_name: 'note',
      object_id: String(id),
      label: removed.title,
      detail: 'Deleted note',
      changes: [],
      actor: actorName(req),
    });
    res.status(204).end();
  });

  router.post('/notes/:id/extract_zip/', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const note = store.notes.find((n) => n.id === id);
    if (!note || !note.file || !note.file.toLowerCase().endsWith('.zip')) {
      res.status(400).json({ detail: 'This note does not have a ZIP file' });
      return;
    }
    const media = store.media.get(note.file.replace(/^\/media\//, ''));
    if (!media) {
      res.status(400).json({ detail: 'ZIP file not found' });
      return;
    }

    const parentFolder = note.folder;
    const zip = new AdmZip(media.buffer);
    const entries = zip.getEntries().filter((e) => !e.isDirectory);
    const prefix = stripCommonZipPrefix(entries.map((e) => e.entryName));
    const folderCache = new Map<string, NoteFolderRecord>();
    const now = new Date().toISOString();

    const getFolder = (relPath: string): number | null => {
      if (!relPath || relPath === '.') return parentFolder;
      const existing = folderCache.get(relPath);
      if (existing) return existing.id;
      const slashIdx = relPath.lastIndexOf('/');
      const parentPath = slashIdx >= 0 ? relPath.slice(0, slashIdx) : '';
      const name = slashIdx >= 0 ? relPath.slice(slashIdx + 1) : relPath;
      const parentId = parentPath ? getFolder(parentPath) : parentFolder;
      const folder: NoteFolderRecord = {
        id: store.nextId('noteFolder'),
        name,
        parent: parentId,
        created_at: now,
      };
      store.noteFolders.push(folder);
      folderCache.set(relPath, folder);
      return folder.id;
    };

    let createdCount = 0;
    for (const entry of entries) {
      const rel = prefix && entry.entryName.startsWith(prefix)
        ? entry.entryName.slice(prefix.length)
        : entry.entryName;
      if (!rel || rel.startsWith('__MACOSX') || rel.includes('/.git/')) continue;
      const slashIdx = rel.lastIndexOf('/');
      const folderPath = slashIdx >= 0 ? rel.slice(0, slashIdx) : '';
      const filename = slashIdx >= 0 ? rel.slice(slashIdx + 1) : rel;
      const folderId = folderPath ? getFolder(folderPath) : parentFolder;
      const raw = entry.getData();
      const newNoteId = store.nextId('note');
      const ext = path.extname(filename).toLowerCase();
      const fileUrl = store.saveMedia(`notes/${newNoteId}_${filename}`, raw, 'application/octet-stream', filename);
      store.notes.push({
        id: newNoteId,
        folder: folderId,
        title: filename,
        file: fileUrl,
        content: BINARY_EXTENSIONS.has(ext) ? '' : raw.toString('utf8'),
        created_at: now,
      });
      createdCount += 1;
    }
    store.notes = store.notes.filter((n) => n.id !== id);
    res.json({ detail: `Extracted ${createdCount} files`, files_count: createdCount });
  });

  // ---------- LINKS ----------

  router.get('/links/', (_req, res) => {
    res.json([...store.links].sort((a, b) => a.order - b.order));
  });

  router.post('/links/', requireAdmin, (req: AuthedRequest, res) => {
    const item = {
      id: store.nextId('link'),
      platform: String(req.body?.platform || ''),
      url: String(req.body?.url || ''),
      icon: String(req.body?.icon || 'custom'),
      order: Number(req.body?.order ?? store.links.length + 1),
    };
    store.links.push(item);
    store.logActivity({
      action: 'added',
      model_name: 'link',
      object_id: String(item.id),
      label: item.platform,
      detail: 'Added social link',
      changes: [],
      actor: actorName(req),
    });
    res.status(201).json(item);
  });

  router.patch('/links/:id/', requireAdmin, (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const item = store.links.find((l) => l.id === id);
    if (!item) {
      res.status(404).json({ detail: 'Not found' });
      return;
    }
    if (req.body?.platform !== undefined) item.platform = String(req.body.platform);
    if (req.body?.url !== undefined) item.url = String(req.body.url);
    if (req.body?.icon !== undefined) item.icon = String(req.body.icon);
    res.json(item);
  });

  router.delete('/links/:id/', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    store.links = store.links.filter((l) => l.id !== id);
    res.status(204).end();
  });

  // ---------- EXPERIENCE ----------

  router.get('/experience/', (_req, res) => {
    res.json([...store.experience].sort((a, b) => a.order - b.order));
  });

  router.post('/experience/', requireAdmin, (req: AuthedRequest, res) => {
    const item = {
      id: store.nextId('experience'),
      company: String(req.body?.company || ''),
      role: String(req.body?.role || ''),
      start_date: String(req.body?.start_date || ''),
      end_date: req.body?.end_date ? String(req.body.end_date) : null,
      is_current: parseBool(req.body?.is_current, false),
      description: String(req.body?.description || ''),
      order: Number(req.body?.order ?? store.experience.length),
    };
    store.experience.push(item);
    store.logActivity({
      action: 'added',
      model_name: 'experience',
      object_id: String(item.id),
      label: `${item.role} @ ${item.company}`,
      detail: 'Added experience',
      changes: [],
      actor: actorName(req),
    });
    res.status(201).json(item);
  });

  router.patch('/experience/:id/', requireAdmin, (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const item = store.experience.find((e) => e.id === id);
    if (!item) {
      res.status(404).json({ detail: 'Not found' });
      return;
    }
    if (req.body?.company !== undefined) item.company = String(req.body.company);
    if (req.body?.role !== undefined) item.role = String(req.body.role);
    if (req.body?.start_date !== undefined) item.start_date = String(req.body.start_date);
    if (req.body?.end_date !== undefined) item.end_date = req.body.end_date ? String(req.body.end_date) : null;
    if (req.body?.is_current !== undefined) {
      item.is_current = parseBool(req.body.is_current, false);
      if (item.is_current) item.end_date = null;
    }
    if (req.body?.description !== undefined) item.description = String(req.body.description);
    if (req.body?.order !== undefined) item.order = Number(req.body.order);
    store.logActivity({
      action: 'updated',
      model_name: 'experience',
      object_id: String(id),
      label: `${item.role} @ ${item.company}`,
      detail: 'Updated experience',
      changes: [],
      actor: actorName(req),
    });
    res.json(item);
  });

  router.delete('/experience/:id/', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    store.experience = store.experience.filter((e) => e.id !== id);
    res.status(204).end();
  });

  // ---------- EDUCATION ----------

  router.get('/education/', (_req, res) => {
    res.json([...store.education].sort((a, b) => a.order - b.order).map(serializeEducation));
  });

  router.post('/education/', requireAdmin, (req: AuthedRequest, res) => {
    const item = {
      id: store.nextId('education'),
      level: String(req.body?.level || 'other'),
      degree: String(req.body?.degree || ''),
      institute: String(req.body?.institute || ''),
      board: String(req.body?.board || ''),
      location: String(req.body?.location || ''),
      start_year: String(req.body?.start_year || ''),
      end_year: String(req.body?.end_year || ''),
      score: String(req.body?.score || ''),
      description: String(req.body?.description || ''),
      order: Number(req.body?.order ?? store.education.length),
    };
    store.education.push(item);
    store.logActivity({
      action: 'added',
      model_name: 'education',
      object_id: String(item.id),
      label: item.degree,
      detail: 'Added education',
      changes: [],
      actor: actorName(req),
    });
    res.status(201).json(serializeEducation(item));
  });

  router.patch('/education/:id/', requireAdmin, (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const item = store.education.find((e) => e.id === id);
    if (!item) {
      res.status(404).json({ detail: 'Not found' });
      return;
    }
    for (const k of ['level', 'degree', 'institute', 'board', 'location', 'start_year', 'end_year', 'score', 'description'] as const) {
      if (req.body?.[k] !== undefined) item[k] = String(req.body[k]);
    }
    if (req.body?.order !== undefined) item.order = Number(req.body.order);
    res.json(serializeEducation(item));
  });

  router.delete('/education/:id/', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    store.education = store.education.filter((e) => e.id !== id);
    res.status(204).end();
  });

  // ---------- SKILLS ----------

  router.get('/skills/', (_req, res) => {
    res.json([...store.skills].sort((a, b) => a.order - b.order));
  });

  router.post('/skills/', requireAdmin, (req: AuthedRequest, res) => {
    const item = {
      id: store.nextId('skill'),
      name: String(req.body?.name || ''),
      category: String(req.body?.category || 'other'),
      icon: String(req.body?.icon || ''),
      proficiency: Number(req.body?.proficiency ?? 80),
      order: Number(req.body?.order ?? store.skills.length),
    };
    store.skills.push(item);
    store.logActivity({
      action: 'added',
      model_name: 'skill',
      object_id: String(item.id),
      label: item.name,
      detail: 'Added skill',
      changes: [],
      actor: actorName(req),
    });
    res.status(201).json(item);
  });

  router.patch('/skills/:id/', requireAdmin, (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const item = store.skills.find((s) => s.id === id);
    if (!item) {
      res.status(404).json({ detail: 'Not found' });
      return;
    }
    if (req.body?.name !== undefined) item.name = String(req.body.name);
    if (req.body?.category !== undefined) item.category = String(req.body.category);
    if (req.body?.icon !== undefined) item.icon = String(req.body.icon);
    if (req.body?.proficiency !== undefined) item.proficiency = Number(req.body.proficiency);
    if (req.body?.order !== undefined) item.order = Number(req.body.order);
    res.json(item);
  });

  router.delete('/skills/:id/', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    store.skills = store.skills.filter((s) => s.id !== id);
    res.status(204).end();
  });

  // ---------- SITE CONTENT ----------

  router.get('/site-content/', (req, res) => {
    const page = req.query.page ? String(req.query.page) : null;
    const list = page ? store.siteContent.filter((c) => c.page === page) : store.siteContent;
    res.json(list);
  });

  router.post('/site-content/', requireAdmin, (req: AuthedRequest, res) => {
    const page = String(req.body?.page || 'home');
    const key = String(req.body?.key || '');
    const value = String(req.body?.value || '');
    const existing = store.siteContent.find((c) => c.page === page && c.key === key);
    if (existing) {
      existing.value = value;
      res.json(existing);
      return;
    }
    const item = { id: store.nextId('siteContent'), page, key, value };
    store.siteContent.push(item);
    store.logActivity({
      action: 'added',
      model_name: 'content',
      object_id: String(item.id),
      label: `${page}.${key}`,
      detail: 'Updated site content',
      changes: [],
      actor: actorName(req),
    });
    res.status(201).json(item);
  });

  router.patch('/site-content/:id/', requireAdmin, (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const item = store.siteContent.find((c) => c.id === id);
    if (!item) {
      res.status(404).json({ detail: 'Not found' });
      return;
    }
    if (req.body?.value !== undefined) item.value = String(req.body.value);
    res.json(item);
  });

  // ---------- PROFILE ----------

  router.get('/profile/', (req: AuthedRequest, res) => {
    if (req.authUser) {
      const own = store.profiles.filter((p) => p.user === req.authUser!.id);
      if (own.length) {
        res.json(own.map(serializeProfile));
        return;
      }
    }
    const admins = store.profiles.filter((p) => p.role === 'admin');
    res.json(admins.map(serializeProfile));
  });

  router.patch('/profile/:id/', requireAdmin, upload.single('avatar'), (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const item = store.profiles.find((p) => p.id === id);
    if (!item) {
      res.status(404).json({ detail: 'Not found' });
      return;
    }
    for (const k of ['full_name', 'tagline', 'phone', 'location', 'github', 'linkedin'] as const) {
      if (req.body?.[k] !== undefined) item[k] = String(req.body[k]);
    }
    if (req.body?.years_experience !== undefined) item.years_experience = Number(req.body.years_experience);
    if (req.body?.clients_satisfied !== undefined) item.clients_satisfied = Number(req.body.clients_satisfied);
    if (req.file) {
      item.avatar = store.saveMedia(`profile/${id}_${req.file.originalname}`, req.file.buffer, req.file.mimetype, req.file.originalname);
    }
    store.logActivity({
      action: 'updated',
      model_name: 'profile',
      object_id: String(id),
      label: item.full_name || 'Profile',
      detail: 'Updated profile settings',
      changes: [],
      actor: actorName(req),
    });
    res.json(serializeProfile(item));
  });

  return router;
}
