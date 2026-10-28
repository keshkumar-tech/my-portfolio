import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AdminBackButton from './AdminBackButton';
import {
  LayoutDashboard, FolderKanban, CheckCircle2, Clock, FolderCheck, Files,
  Code2, Link2, Award, FileText, NotebookText, UserCog, PencilRuler, LogOut, Menu, X,
  Sparkles, Briefcase, Users, Eye, FolderLock, Globe, Smartphone, HelpCircle,
  GraduationCap,
} from 'lucide-react';

const items = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/projects', label: 'All Projects', icon: FolderKanban },
  { to: '/admin/projects/web', label: 'Web Projects', icon: Globe },
  { to: '/admin/projects/app', label: 'App Projects', icon: Smartphone },
  { to: '/admin/projects/active', label: 'Active Projects', icon: CheckCircle2 },
  { to: '/admin/projects/in-progress', label: 'In-Progress Projects', icon: Clock },
  { to: '/admin/projects/completed', label: 'Completed Projects', icon: FolderCheck },
  { to: '/admin/skills', label: 'Skills', icon: Sparkles },
  { to: '/admin/experience', label: 'Experience', icon: Briefcase },
  { to: '/admin/education', label: 'Education', icon: GraduationCap },
  { to: '/admin/files', label: 'All Files', icon: Files },
  { to: '/admin/code-viewer', label: 'Code Viewer', icon: Code2 },
  { to: '/admin/links', label: 'All Links', icon: Link2 },
  { to: '/admin/certificates', label: 'Certificates & Achievements', icon: Award },
  { to: '/admin/resume', label: 'My Resume', icon: FileText },
  { to: '/admin/notes', label: 'Development Notes', icon: NotebookText },
  { to: '/admin/documents', label: 'My Documents', icon: FolderLock },
  { to: '/admin/profile', label: 'Profile', icon: UserCog },
  { to: '/admin/content', label: 'Frontend Content Update', icon: PencilRuler },
  { to: '/admin/faqs', label: 'FAQs', icon: HelpCircle },
];

export default function AdminLayout() {
  const [open, setOpen] = useState(true);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const { logout, isViewer, isAdmin } = useAuth();

  /**
   * Ends the session and lands on the public home page (not /login).
   * <ProtectedRoute> performs the redirect — see logout() in AuthContext.
   */
  const doLogout = () => {
    setShowLogoutConfirm(false);
    logout();
  };

  return (
    <div className="h-screen overflow-hidden flex bg-dark">
      <aside className={`${open ? 'w-72' : 'w-20'} transition-all duration-300 glass border-r border-white/10 flex flex-col shrink-0 h-screen`}>
        <div className="flex items-center justify-between p-4 border-b border-white/10">
          {open && <span className="font-heading font-bold gradient-text-animated">Admin Panel</span>}
          <button onClick={() => setOpen(!open)} aria-label="Toggle sidebar" className="text-light/70 hover:text-accent">
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-1">
          {items.map((it, idx) => (
            <NavLink key={it.to} to={it.to} end={it.end}
              className={({ isActive }) =>
                `nav-glow ${['accent-a','accent-b','accent-c','accent-d','accent-e','accent-f'][idx % 6]} flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                  isActive ? 'bg-gradient-to-r from-primary to-secondary text-white font-semibold' : 'text-light/70 hover:bg-white/5 hover:text-white'
                }`
              }>
              <it.icon size={18} className="shrink-0" />
              {open && <span className="truncate">{it.label}</span>}
            </NavLink>
          ))}

          {isAdmin && (
            <NavLink to="/admin/access"
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                  isActive ? 'bg-gradient-to-r from-primary to-secondary text-white font-semibold' : 'text-light/70 hover:bg-white/5 hover:text-white'
                }`
              }>
              <Users size={18} className="shrink-0" />
              {open && <span className="truncate">Manage Access</span>}
            </NavLink>
          )}

          <button onClick={() => setShowLogoutConfirm(true)}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-red-400 hover:bg-red-500/10 transition-colors mt-4">
            <LogOut size={18} />
            {open && <span>Logout</span>}
          </button>
        </nav>
      </aside>

      <main className="flex-1 overflow-y-auto p-6 md:p-10 flex-col">
        <AdminBackButton />
        {isViewer && (
          <div className="flex items-center gap-2 bg-accent/10 border border-accent/30 text-accent text-sm rounded-xl px-4 py-3 mb-6 shrink-0">
            <Eye size={16} className="shrink-0" />
            <span>You're in <strong>view-only mode</strong> — you can browse everything, but adding, editing, deleting, and uploading are disabled.</span>
          </div>
        )}
        <div className="flex-1 min-h-0 flex-col">
          <Outlet />
        </div>
      </main>

      {showLogoutConfirm && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-6">
          <div className="glass rounded-2xl p-8 max-w-sm w-full text-center">
            <p className="text-lg font-semibold mb-6">Are you sure you want to logout?</p>
            <div className="flex gap-4 justify-center">
              <button onClick={() => setShowLogoutConfirm(false)} className="px-6 py-2 rounded-full border border-white/20 hover:border-accent">Cancel</button>
              <button onClick={doLogout} className="px-6 py-2 rounded-full bg-gradient-to-r from-primary to-secondary text-white font-bold">OK</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}