import { useEffect, useState } from 'react';
import api, { API_BASE } from '../../api/axios';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { Link, useNavigate } from 'react-router-dom';
import {
  FolderKanban, Files, CheckCircle2, Clock, FolderCheck, NotebookText,
  Link2, Award, Sparkles, Briefcase, FileText, Users, Eye, Shield,
  Activity, TrendingUp, Layers, AlertTriangle, ImageOff, FileArchive,
  RefreshCw, Plus, Code2, PencilRuler, ArrowRight, Database,
  ChevronDown, ChevronRight, Folder, UserCircle, FolderLock,
  PlusCircle, MinusCircle, PencilLine, Globe, Smartphone,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import ThemeToggle from '../../components/ThemeToggle';

const COLORS = ['#6D28D9', '#EC4899', '#8B5CF6', '#22D3EE', '#F59E0B', '#10B981'];

/** Accent classes (index.css) cycled across stat cards, panels and rows. */
const ACCENTS = ['accent-a', 'accent-b', 'accent-c', 'accent-d', 'accent-e', 'accent-f'];
const accentAt = (i) => ACCENTS[i % ACCENTS.length];

const ACTIVITY_STYLES = {
  project: { icon: FolderKanban, color: 'text-violet-400', bg: 'bg-violet-500/15' },
  file: { icon: Code2, color: 'text-cyan-400', bg: 'bg-cyan-500/15' },
  folder: { icon: Folder, color: 'text-sky-400', bg: 'bg-sky-500/15' },
  note: { icon: NotebookText, color: 'text-amber-400', bg: 'bg-amber-500/15' },
  note_folder: { icon: Folder, color: 'text-amber-400', bg: 'bg-amber-500/15' },
  resume: { icon: FileText, color: 'text-emerald-400', bg: 'bg-emerald-500/15' },
  certificate: { icon: Award, color: 'text-fuchsia-400', bg: 'bg-fuchsia-500/15' },
  link: { icon: Link2, color: 'text-blue-400', bg: 'bg-blue-500/15' },
  experience: { icon: Briefcase, color: 'text-orange-400', bg: 'bg-orange-500/15' },
  skill: { icon: Sparkles, color: 'text-pink-400', bg: 'bg-pink-500/15' },
  content: { icon: PencilRuler, color: 'text-teal-400', bg: 'bg-teal-500/15' },
  profile: { icon: UserCircle, color: 'text-indigo-400', bg: 'bg-indigo-500/15' },
  document: { icon: FolderLock, color: 'text-rose-400', bg: 'bg-rose-500/15' },
};

const ACTION_META = {
  added: { label: 'Added', icon: PlusCircle, color: 'text-emerald-400' },
  updated: { label: 'Updated', icon: PencilLine, color: 'text-amber-400' },
  deleted: { label: 'Deleted', icon: MinusCircle, color: 'text-red-400' },
};

export default function Dashboard() {
  const { user, isViewer } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [openActivity, setOpenActivity] = useState(new Set());
  const [profile, setProfile] = useState(null);

  const toggleActivity = (i) => {
    setOpenActivity((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i); else next.add(i);
      return next;
    });
  };

  const load = () => {
    setRefreshing(true);
    api.get('/dashboard/stats/')
      .then((r) => setStats(r.data))
      .catch(() => {})
      .finally(() => setRefreshing(false));
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    api.get('/auth/me/')
      .then((r) => setProfile(r.data))
      .catch(() => {});
  }, []);

  if (!stats) return <p className="text-muted font-mono">Loading overview...</p>;

  // Build the avatar URL (same convention used elsewhere in the app).
  const avatarUrl = profile?.avatar
    ? (profile.avatar.startsWith('http')
        ? profile.avatar
        : `${API_BASE.replace('/api', '')}${profile.avatar}`)
    : null;
  const displayName = profile?.full_name || user?.full_name || user?.email || 'User';
  const initials = displayName.trim().charAt(0).toUpperCase();

  const primaryCards = [
    { label: 'Total Projects', value: stats.total_projects, icon: FolderKanban, to: '/admin/projects', tint: 'from-violet-500/20 to-transparent' },
    { label: 'Web Projects', value: stats.total_web_projects ?? 0, icon: Globe, to: '/admin/projects/web', tint: 'from-sky-500/20 to-transparent' },
    { label: 'App Projects', value: stats.total_app_projects ?? 0, icon: Smartphone, to: '/admin/projects/app', tint: 'from-teal-500/20 to-transparent' },
    { label: 'Code Files', value: stats.total_files, icon: Files, to: '/admin/files', tint: 'from-cyan-500/20 to-transparent' },
    { label: 'Active', value: stats.active_projects, icon: CheckCircle2, to: '/admin/projects/active', tint: 'from-emerald-500/20 to-transparent' },
    { label: 'In-Progress', value: stats.in_progress_projects, icon: Clock, to: '/admin/projects/in-progress', tint: 'from-amber-500/20 to-transparent' },
    { label: 'Completed', value: stats.completed_projects, icon: FolderCheck, to: '/admin/projects/completed', tint: 'from-fuchsia-500/20 to-transparent' },
  ];

  const secondaryCards = [
    { label: 'Skills', value: stats.total_skills, icon: Sparkles, to: '/admin/skills' },
    { label: 'Experience', value: stats.total_experience, icon: Briefcase, to: '/admin/experience' },
    { label: 'Certificates', value: stats.total_certificates, icon: Award, to: '/admin/certificates' },
    { label: 'Notes', value: stats.total_notes, icon: NotebookText, to: '/admin/notes' },
    { label: 'Links', value: stats.total_links, icon: Link2, to: '/admin/links' },
    { label: 'Resumes', value: stats.total_resumes, icon: FileText, to: '/admin/resume' },
  ];

  const quickLinks = [
    { label: 'New Project', icon: Plus, to: '/admin/projects' },
    { label: 'Code Viewer', icon: Code2, to: '/admin/code-viewer' },
    { label: 'Upload Note', icon: NotebookText, to: '/admin/notes' },
    { label: 'Edit Content', icon: PencilRuler, to: '/admin/content' },
    { label: 'Add Skill', icon: Sparkles, to: '/admin/skills' },
    { label: 'Add Link', icon: Link2, to: '/admin/links' },
    { label: 'Certificates', icon: Award, to: '/admin/certificates' },
    { label: 'Profile', icon: Users, to: '/admin/profile' },
  ];

  const attention = [];
  if (stats.projects_missing_zip > 0)
    attention.push({ icon: FileArchive, label: `${stats.projects_missing_zip} project(s) without a ZIP`, to: '/admin/projects' });
  if (stats.projects_missing_thumb > 0)
    attention.push({ icon: ImageOff, label: `${stats.projects_missing_thumb} project(s) without a thumbnail`, to: '/admin/projects' });

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Dashboard Overview</h1>
          <p className="text-muted text-sm mt-1">
            Welcome back{user?.full_name ? `, ${user.full_name}` : ''} â€” here's your portfolio at a glance.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/admin/profile')}
            title="Open profile"
            aria-label="Open profile"
            className="avatar-ring group relative w-10 h-10 rounded-full overflow-hidden border-2 border-white/15 hover:border-accent transition-colors shrink-0"
          >
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={displayName}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary to-secondary text-white text-sm font-bold">
                {initials}
              </span>
            )}
          </button>
          <span className="hidden sm:inline-flex items-center gap-2 text-xs font-mono px-3 py-1.5 rounded-full glass text-light/70">
            {isViewer ? <Eye size={14} className="text-accent" /> : <Shield size={14} className="text-accent" />}
            {isViewer ? 'Viewer access' : 'Super Admin'}
          </span>
          <ThemeToggle />
          <button onClick={load} disabled={refreshing}
            className="btn-ghost-vivid accent-b flex items-center gap-2 rounded-full px-4 py-2 glass text-sm font-semibold disabled:opacity-50">
            <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>
      </div>

      {/* Primary stat cards â€” each carries its own accent hue and glow. */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {primaryCards.map((c, i) => (
          <Link key={c.label} to={c.to}
            className={`stat-vivid ${accentAt(i)} glass rounded-2xl p-5 overflow-hidden`}>
            <div className={`absolute inset-0 bg-gradient-to-br ${c.tint} opacity-0 group-hover:opacity-100 transition-opacity`} />
            <div className="relative">
              <span className={`icon-vivid ${accentAt(i)} w-10 h-10 mb-3`}>
                <c.icon size={20} />
              </span>
              <p className="stat-number text-3xl font-extrabold">{c.value}</p>
              <p className="text-muted text-xs font-mono mt-1">{c.label}</p>
            </div>
          </Link>
        ))}
      </div>

      {/* Secondary stat cards */}
      <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
        {secondaryCards.map((c, i) => (
          <Link key={c.label} to={c.to}
            className={`stat-vivid ${accentAt(i + 2)} glass rounded-xl p-4 flex-col items-center text-center`}>
            <span className={`icon-vivid ${accentAt(i + 2)} w-8 h-8 mb-2`}>
              <c.icon size={16} />
            </span>
            <p className="stat-number text-xl font-bold">{c.value}</p>
            <p className="text-muted text-[11px] font-mono mt-0.5">{c.label}</p>
          </Link>
        ))}
      </div>

      {/* Quick links + completion */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="panel-vivid accent-a glass rounded-2xl p-6 lg:col-span-2">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <span className="icon-vivid accent-a w-7 h-7"><TrendingUp size={15} /></span> Quick Actions
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {quickLinks.map((q, i) => (
              <Link key={q.label} to={q.to}
                className={`chip-hover ${accentAt(i)} flex-col items-center gap-2 rounded-xl p-3 bg-white/5 text-center`}>
                <span className={`icon-vivid ${accentAt(i)} w-8 h-8`}><q.icon size={16} /></span>
                <span className="text-xs font-medium">{q.label}</span>
              </Link>
            ))}
          </div>
        </div>

        <div className="panel-vivid accent-b glass rounded-2xl p-6 flex-col justify-between">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <span className="icon-vivid accent-a w-7 h-7"><Database size={15} /></span> Completion Rate
          </h3>
          <div className="flex items-center justify-center">
            <div className="relative w-40 h-40">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={[{ v: stats.completion_rate }, { v: 100 - stats.completion_rate }]}
                    dataKey="v" innerRadius={52} outerRadius={70} startAngle={90} endAngle={-270} stroke="none">
                    <Cell fill="#8B5CF6" />
                    <Cell fill="#ffffff12" />
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              {/* `flex` was missing alongside `flex-col`, so the centering never
                  applied and the label spilled outside the ring. */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="stat-number text-3xl font-extrabold leading-none">
                  {stats.completion_rate}%
                </span>
                <span className="text-[11px] text-muted font-mono mt-1">completed</span>
              </div>
            </div>
          </div>
          <p className="text-center text-muted text-xs font-mono mt-2">
            {stats.completed_projects} of {stats.total_projects} projects done
          </p>
        </div>
      </div>

      {/* Charts row */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="panel-vivid accent-c glass rounded-2xl p-6">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <span className="icon-vivid accent-b w-7 h-7"><FolderKanban size={15} /></span> Projects by Status
          </h3>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={stats.by_status} dataKey="count" nameKey="status" outerRadius={90} label>
                {stats.by_status.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="panel-vivid accent-d glass rounded-2xl p-6">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <span className="icon-vivid accent-c w-7 h-7"><Layers size={15} /></span> Status Breakdown
          </h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={stats.by_status}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff15" />
              <XAxis dataKey="status" stroke="#9CA3AF" fontSize={12} />
              <YAxis stroke="#9CA3AF" fontSize={12} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="count" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top tech + skills + attention */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="panel-vivid accent-e glass rounded-2xl p-6">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <span className="icon-vivid accent-d w-7 h-7"><Layers size={15} /></span> Top Technologies
          </h3>
          {stats.tech_stack.length === 0 ? (
            <p className="text-muted font-mono text-sm">No tech stack data yet.</p>
          ) : (
            <div className="space-y-3">
              {stats.tech_stack.map((t, i) => {
                const max = stats.tech_stack[0].count || 1;
                return (
                  <div key={t.name}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-medium">{t.name}</span>
                      <span className="text-muted font-mono">{t.count}</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                      <div className={`hbar-vivid ${accentAt(i)} h-full rounded-full`}
                        style={{ width: `${(t.count / max) * 100}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="panel-vivid accent-f glass rounded-2xl p-6">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <span className="icon-vivid accent-e w-7 h-7"><Sparkles size={15} /></span> Skills by Category
          </h3>
          {stats.skills_by_category.length === 0 ? (
            <p className="text-muted font-mono text-sm">No skills added yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={stats.skills_by_category} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff15" horizontal={false} />
                <XAxis type="number" stroke="#9CA3AF" fontSize={11} allowDecimals={false} />
                <YAxis type="category" dataKey="name" stroke="#9CA3AF" fontSize={10} width={90} />
                <Tooltip />
                <Bar dataKey="count" fill="#22D3EE" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="panel-vivid accent-a glass rounded-2xl p-6">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <span className="icon-vivid accent-f w-7 h-7"><AlertTriangle size={15} /></span> Needs Attention
          </h3>
          {attention.length === 0 ? (
            <div className="flex items-center gap-2 text-emerald-400 text-sm font-mono">
              <CheckCircle2 size={16} /> Everything looks complete.
            </div>
          ) : (
            <div className="space-y-3">
              {attention.map((a) => (
                <Link key={a.label} to={a.to}
                  className="row-vivid accent-e flex items-center gap-3 rounded-xl p-3 bg-amber-500/10">
                  <a.icon size={18} className="text-amber-400 shrink-0" />
                  <span className="text-sm flex-1">{a.label}</span>
                  <ArrowRight size={14} className="text-amber-400" />
                </Link>
              ))}
            </div>
          )}

          <h3 className="font-semibold mt-6 mb-3 flex items-center gap-2">
            <Users size={17} className="text-accent" /> Team Access
          </h3>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-white/5 p-3">
              <p className="text-lg font-bold">{stats.total_admins}</p>
              <p className="text-[11px] text-muted font-mono">Admins</p>
            </div>
            <div className="rounded-xl bg-white/5 p-3">
              <p className="text-lg font-bold">{stats.total_viewers}</p>
              <p className="text-[11px] text-muted font-mono">Viewers</p>
            </div>
            <div className="rounded-xl bg-white/5 p-3">
              <p className="text-lg font-bold">{stats.total_accounts}</p>
              <p className="text-[11px] text-muted font-mono">Total</p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom row: Top projects + Activity feed */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="panel-vivid accent-b glass rounded-2xl p-6">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <span className="icon-vivid accent-a w-7 h-7"><FolderKanban size={15} /></span> Top Projects by Files
          </h3>
          {stats.top_projects.length === 0 ? (
            <p className="text-muted font-mono text-sm">No projects yet.</p>
          ) : (
            <div className="space-y-2">
              {stats.top_projects.map((p, i) => (
                <button key={p.id} onClick={() => navigate(`/admin/code-viewer?project=${p.id}`)}
                  className={`row-vivid ${accentAt(i)} w-full flex items-center gap-3 rounded-xl p-3 bg-white/5 text-left`}>
                  <span className={`icon-vivid ${accentAt(i)} w-9 h-9 shrink-0`}>
                    <FolderKanban size={16} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-sm truncate">{p.title}</p>
                    <p className="text-muted text-[11px] font-mono">{p.status} Â· {p.has_zip ? 'ZIP âœ“' : 'no ZIP'}</p>
                  </div>
                  <span className="text-xs font-mono text-accent shrink-0">{p.files} files</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="panel-vivid accent-c glass rounded-2xl p-6">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <span className="icon-vivid accent-b w-7 h-7"><Activity size={15} /></span> Recent Activity
          </h3>
          {stats.recent_activity.length === 0 ? (
            <p className="text-muted font-mono text-sm">No activity yet.</p>
          ) : (
            <div className="space-y-1 max-h-[380px] overflow-y-auto pr-1">
              {stats.recent_activity.map((a, i) => {
                const s = ACTIVITY_STYLES[a.type] || ACTIVITY_STYLES.project;
                const Icon = s.icon;
                const meta = ACTION_META[a.action] || ACTION_META.updated;
                const ActionIcon = meta.icon;
                const changes = a.changes || [];
                const isOpen = openActivity.has(i);
                return (
                  <div key={i} className="border-b border-white/5 last:border-0">
                    <button type="button" onClick={() => toggleActivity(i)}
                      className={`row-vivid ${accentAt(i)} w-full flex items-start gap-3 py-2.5 text-left rounded-lg px-1`}>
                      <div className={`w-8 h-8 rounded-lg ${s.bg} flex items-center justify-center shrink-0`}>
                        <Icon size={15} className={s.color} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm truncate flex items-center gap-2">
                          <span className="truncate">{a.label}</span>
                          <span className={`inline-flex items-center gap-1 text-[10px] font-semibold shrink-0 ${meta.color}`}>
                            <ActionIcon size={11} /> {meta.label}
                          </span>
                        </p>
                        <p className="text-muted text-[11px] font-mono truncate">{a.detail}</p>
                      </div>
                      <span className="text-[11px] text-muted font-mono shrink-0 mt-0.5">{a.relative}</span>
                      {isOpen
                        ? <ChevronDown size={14} className="text-muted shrink-0 mt-1" />
                        : <ChevronRight size={14} className="text-muted shrink-0 mt-1" />}
                    </button>

                    {isOpen && (
                      <div className="ml-11 mb-3 rounded-xl bg-white/5 p-3 space-y-2">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono text-muted">
                          <span className={`inline-flex items-center gap-1 ${meta.color}`}>
                            <ActionIcon size={12} /> {meta.label}
                          </span>
                          <span>Â· {a.type}</span>
                          {a.actor && <span>Â· by {a.actor}</span>}
                        </div>

                        {changes.length > 0 ? (
                          <div className="space-y-1">
                            {changes.map((c, ci) => (
                              <div key={ci} className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                                <span className="text-light/70 font-semibold">{c.field}:</span>
                                {c.old != null && c.old !== 'â€”' && (
                                  <span className="text-red-300/80 line-through">{c.old}</span>
                                )}
                                {c.old != null && c.old !== 'â€”' && c.new != null && c.new !== 'â€”' && (
                                  <ArrowRight size={11} className="text-muted" />
                                )}
                                {c.new != null && c.new !== 'â€”' && (
                                  <span className="text-emerald-300">{c.new}</span>
                                )}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-muted text-[11px] font-mono">
                            {a.action === 'deleted'
                              ? 'This item was removed.'
                              : 'No field-level details recorded.'}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
