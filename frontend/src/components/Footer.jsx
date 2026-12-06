import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { iconForPlatform } from '../pages/admin/AllLinks';
import usePrimaryResume from '../hooks/usePrimaryResume';
import ResumeDownloadModal from './ResumeDownloadModal';
import { Mail, Phone, MapPin, ArrowUpRight, Heart, Download } from 'lucide-react';

const quickLinks = [
  { to: '/about', label: 'About' },
  { to: '/skills', label: 'Skills' },
  { to: '/experience', label: 'Experience' },
  { to: '/education', label: 'Education' },
  { to: '/projects', label: 'Projects' },
  { to: '/achievements', label: 'Achievements' },
  { to: '/contact', label: 'Contact' },
];

export default function Footer() {
  const [links, setLinks] = useState([]);
  const [profile, setProfile] = useState(null);
  const [confirmResume, setConfirmResume] = useState(false);
  const { resumeUrl, resumeTitle } = usePrimaryResume();

  useEffect(() => {
    api.get('/links/').then((r) => setLinks(r.data)).catch(() => {});
    api.get('/profile/').then((r) => setProfile(r.data[0])).catch(() => {});
  }, []);

  return (
    <footer className="relative mt-10 sm:mt-12 border-t border-white/10 overflow-hidden">
      <div className="absolute -bottom-40 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-primary/10 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 sm:pt-12 pb-7 relative z-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr] gap-8 sm:gap-10 pb-9">
          {/* Brand */}
          <div className="sm:col-span-2 lg:col-span-1 min-w-0">
            <Link to="/" className="font-heading font-extrabold text-2xl gradient-text inline-block mb-3">
              {profile?.full_name || 'Kesh Kumar'}
            </Link>
            <p className="text-muted text-sm max-w-sm leading-relaxed mb-5">
              {profile?.tagline || 'Full Stack Developer | Angular, React, Python (Django), MySQL'} — building and maintaining production web and mobile applications.
            </p>
            {links.length > 0 && (
              <div className="flex flex-wrap gap-3">
                {links.map((l) => {
                  const Icon = iconForPlatform(l.icon);
                  return (
                    <a key={l.id} href={l.url} target="_blank" rel="noreferrer" title={l.platform} aria-label={l.platform}
                      className="w-10 h-10 flex items-center justify-center rounded-full glass text-light/70 hover:text-accent hover:border-accent/50 transition-colors">
                      <Icon size={17} />
                    </a>
                  );
                })}
              </div>
            )}
          </div>

          {/* Quick links */}
          <div>
            <p className="font-heading font-semibold text-sm uppercase tracking-widest text-light/50 mb-4">Quick Links</p>
            <ul className="space-y-2.5">
              {quickLinks.map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className="text-muted text-sm hover:text-accent transition-colors inline-flex items-center gap-1 group">
                    {l.label}
                    <ArrowUpRight size={13} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact snippet */}
          <div>
            <p className="font-heading font-semibold text-sm uppercase tracking-widest text-light/50 mb-4">Get In Touch</p>
            <ul className="space-y-3 text-sm">
              {(profile?.email || profile?.user?.email) && (
                <li className="flex items-center gap-2.5 text-muted">
                  <Mail size={15} className="text-accent shrink-0" />
                  <span className="truncate">{profile.email || profile.user?.email}</span>
                </li>
              )}
              {profile?.phone && (
                <li className="flex items-center gap-2.5 text-muted">
                  <Phone size={15} className="text-accent shrink-0" />
                  {profile.phone}
                </li>
              )}
              {profile?.location && (
                <li className="flex items-center gap-2.5 text-muted">
                  <MapPin size={15} className="text-accent shrink-0" />
                  <span>{profile.location}</span>
                </li>
              )}
            </ul>
            <div className="flex flex-wrap items-center gap-3 mt-5">
              <Link to="/contact"
                className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 bg-gradient-to-r from-primary to-secondary text-white text-sm font-bold shadow-lg hover:scale-105 active:scale-95 transition-transform">
                Let's Talk <ArrowUpRight size={15} />
              </Link>
              {resumeUrl && (
                <button
                  type="button"
                  onClick={() => setConfirmResume(true)}
                  className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 border border-white/20 text-sm font-semibold hover:border-accent hover:text-accent transition-colors"
                >
                  <Download size={14} /> Resume
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-white/10 pt-6 flex flex-col md:flex-row items-center justify-between gap-3">
          <p className="text-muted text-xs font-mono">© {new Date().getFullYear()} {profile?.full_name || 'Kesh Kumar'}. All rights reserved.</p>
          <p className="text-muted text-xs font-mono flex items-center gap-1.5">
            Built with <Heart size={12} className="text-secondary fill-secondary" /> using React, TypeScript & Python
          </p>
        </div>
      </div>

      <ResumeDownloadModal
        open={confirmResume}
        onClose={() => setConfirmResume(false)}
        resumeUrl={resumeUrl}
        resumeTitle={resumeTitle}
      />
    </footer>
  );
}