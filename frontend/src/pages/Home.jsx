import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Hero from '../components/Hero';
import Reveal from '../components/Reveal';
import api, { API_BASE } from '../api/axios';
import useSiteContent from '../hooks/useSiteContent';
import { Briefcase, FolderGit2, Users } from 'lucide-react';
import ChatWidget from '../components/ChatWidget';

const HOME_DEFAULTS = {
  hero_eyebrow: 'Welcome to my portfolio',
  hero_greeting: "Hi, I'm",
  hero_name: 'Your Name',
  hero_roles: 'Full Stack Developer,React Specialist,Django Developer',
  hero_description: 'I build fast, scalable, and beautiful web applications from front to back — turning ideas into polished digital products.',
  about_heading: 'About Me',
  about_preview: 'A quick glimpse into who I am and what I do.',
  skills_heading: 'Skills',
  experience_heading: 'Experience',
  projects_heading: 'Projects',
  achievements_heading: 'Achievements',
};

export default function Home() {
  const content = useSiteContent('home', HOME_DEFAULTS);
  const [projects, setProjects] = useState([]);
  const [skills, setSkills] = useState([]);
  const [experience, setExperience] = useState([]);
  const [certs, setCerts] = useState([]);
  const [profile, setProfile] = useState(null);
  const [resumes, setResumes] = useState([]);

  useEffect(() => {
    api.get('/projects/').then((r) => setProjects(r.data)).catch(() => {});
    api.get('/skills/').then((r) => setSkills(r.data.slice(0, 6))).catch(() => {});
    api.get('/experience/').then((r) => setExperience(r.data.slice(0, 4))).catch(() => {});
    api.get('/certificates/').then((r) => setCerts(r.data.slice(0, 3))).catch(() => {});
    api.get('/profile/').then((r) => setProfile(r.data[0])).catch(() => {});
    api.get('/resumes/').then((r) => setResumes(r.data)).catch(() => {});
  }, []);

  const avatarUrl = profile?.avatar
    ? (profile.avatar.startsWith('http') ? profile.avatar : `${API_BASE.replace('/api', '')}${profile.avatar}`)
    : null;
  const primaryResume = resumes.find((r) => r.is_primary) || resumes[0];
  const resumeUrl = primaryResume
    ? (primaryResume.file.startsWith('http') ? primaryResume.file : `${API_BASE.replace('/api', '')}${primaryResume.file}`)
    : null;

  const stats = [
    { icon: Briefcase, label: 'Years of Experience', value: profile?.years_experience ?? 0 },
    { icon: FolderGit2, label: 'Projects Completed', value: projects.length },
    { icon: Users, label: 'Clients Satisfied', value: profile?.clients_satisfied ?? 0 },
  ];

  return (
    <div>
      <Hero content={content} avatarUrl={avatarUrl} resumeUrl={resumeUrl} />

      {/* Stats */}
      <section className="max-w-7xl mx-auto px-6 py-16 grid grid-cols-1 md:grid-cols-3 gap-6">
        {stats.map((s, i) => (
          <Reveal key={s.label} delay={i * 0.1}>
            <div className="glass rounded-2xl p-8 text-center">
              <s.icon className="mx-auto mb-3 text-accent" size={32} />
              <p className="text-4xl font-extrabold gradient-text">{s.value}+</p>
              <p className="text-muted mt-2 font-mono text-sm">{s.label}</p>
            </div>
          </Reveal>
        ))}
      </section>

      {/* About preview */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <Reveal>
          <h2 className="text-3xl font-bold mb-3">{content.about_heading}</h2>
          <p className="text-muted max-w-2xl mb-6">{content.about_preview}</p>
          <Link to="/about" className="text-accent font-mono text-sm hover:underline">Read full story →</Link>
        </Reveal>
      </section>

      {/* Skills preview */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <Reveal>
          <h2 className="text-3xl font-bold mb-6">{content.skills_heading}</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {skills.map((s) => (
              <div key={s.id} className="glass rounded-xl p-4 text-center hover:-translate-y-1 transition-transform">
                <p className="font-semibold">{s.name}</p>
              </div>
            ))}
          </div>
          <Link to="/skills" className="inline-block mt-6 text-accent font-mono text-sm hover:underline">See all skills →</Link>
        </Reveal>
      </section>

      {/* Experience preview */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <Reveal>
          <h2 className="text-3xl font-bold mb-6">{content.experience_heading}</h2>
          <div className="grid md:grid-cols-2 gap-5">
            {experience.map((e, i) => (
  <Link key={e.id} to={`/experience#exp-${e.id}`} className="relative bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 overflow-hidden hover:-translate-y-1.5 hover:border-accent/60 hover:shadow-xl hover:shadow-accent/10 transition-all block">
    <div className="absolute -bottom-8 -left-8 w-28 h-28 bg-secondary/20 rounded-full blur-2xl" />
    <div className="relative z-10">
      <div className="flex items-center justify-between mb-3">
        <span className="font-mono text-accent text-xs">{String(i + 1).padStart(2, '0')}</span>
        {e.is_current && (
          <span className="text-[10px] font-mono uppercase px-2.5 py-1 rounded-full bg-green-500/15 text-green-400">Current</span>
        )}
      </div>
      <p className="font-bold text-lg mb-1">{e.role}</p>
      <p className="text-accent text-sm font-medium mb-2">{e.company}</p>
      <p className="text-muted text-xs font-mono">
        {e.start_date} — {e.is_current ? 'Present' : e.end_date}
      </p>
    </div>
  </Link>
))}
          </div>
          <Link to="/experience" className="inline-block mt-6 text-accent font-mono text-sm hover:underline">Full experience →</Link>
        </Reveal>
      </section>

      {/* Projects preview */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <Reveal>
          <h2 className="text-3xl font-bold mb-6">{content.projects_heading}</h2>
          <div className="grid md:grid-cols-2 gap-5">
            {projects.slice(0, 4).map((p, i) => (
  <Link key={p.id} to={`/projects#project-${p.id}`} className="relative bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 overflow-hidden hover:-translate-y-1.5 hover:border-accent/60 hover:shadow-xl hover:shadow-accent/10 transition-all block">
    <div className="absolute -top-8 -right-8 w-28 h-28 bg-primary/20 rounded-full blur-2xl" />
    <div className="relative z-10">
      <div className="flex items-center justify-between mb-3">
        <span className="font-mono text-accent text-xs">{String(i + 1).padStart(2, '0')}</span>
        {p.status && (
          <span className={`text-[10px] font-mono uppercase px-2.5 py-1 rounded-full ${
            p.status === 'completed' ? 'bg-green-500/15 text-green-400' :
            p.status === 'in_progress' ? 'bg-yellow-500/15 text-yellow-400' :
            'bg-accent/15 text-accent'
          }`}>
            {p.status.replace('_', ' ')}
          </span>
        )}
      </div>
      <p className="font-bold text-lg mb-1.5">{p.title}</p>
      <p className="text-muted text-sm line-clamp-2 mb-3">{p.description}</p>
      {p.tech_stack && (
        <div className="flex flex-wrap gap-1.5">
          {p.tech_stack.split(',').slice(0, 3).map((t) => (
            <span key={t} className="text-[10px] font-mono bg-white/5 border border-white/10 rounded-full px-2.5 py-1">{t.trim()}</span>
          ))}
        </div>
      )}
    </div>
  </Link>
))}
          </div>
          <Link to="/projects" className="inline-block mt-6 text-accent font-mono text-sm hover:underline">All projects →</Link>
        </Reveal>
      </section>

      {/* Achievements preview */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <Reveal>
          <h2 className="text-3xl font-bold mb-6">{content.achievements_heading}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {certs.map((c) => (
  <Link key={c.id} to={`/achievements#cert-${c.id}`} className="glass rounded-xl p-4 block hover:-translate-y-1 transition-transform">
    <p className="font-bold">{c.title}</p>
    <p className="text-muted text-sm">{c.date}</p>
  </Link>
))}
          </div>
          <Link to="/achievements" className="inline-block mt-6 text-accent font-mono text-sm hover:underline">See all →</Link>
        </Reveal>
      </section>
      <ChatWidget />
    </div>
  );
}