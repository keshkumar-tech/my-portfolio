import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Hero from '../components/Hero';
import Reveal from '../components/Reveal';
import FaqSection from '../components/FaqSection';
import api, { API_BASE } from '../api/axios';
import useSiteContent from '../hooks/useSiteContent';
import { Briefcase, FolderGit2, Users, User, MapPin, ArrowRight } from 'lucide-react';

/** Vivid accent classes (index.css) cycled across the preview cards. */
const ACCENTS = ['accent-a', 'accent-b', 'accent-c', 'accent-d', 'accent-e', 'accent-f'];

const HOME_DEFAULTS = {
  hero_eyebrow: 'Welcome to my portfolio',
  hero_greeting: "Hi, I'm",
  hero_name: 'Your Name',
  hero_roles: 'Full Stack Developer,React Specialist,Django Developer',
  hero_description: 'I build fast, scalable, and beautiful web applications from front to back — turning ideas into polished digital products.',
  about_heading: 'About Me',
  about_preview: "I'm a Full Stack Developer who enjoys owning a feature end to end — the interface a user sees, the API behind it, and the database underneath. I've built products for healthcare, government, real estate and business-automation clients, and I care as much about clean code as I do about how the final screen actually feels to use.\n\nWhen I'm not building, I'm usually learning: a new framework, a better way to test, or a tool that makes the next project faster than the last.",
  skills_heading: 'Skills',
  experience_heading: 'Experience',
  projects_heading: 'Projects',
  achievements_heading: 'Achievements',
  services_heading: 'What I Do',
  services_subheading: 'From first sketch to production deploy — here is where I can help.',
  process_heading: 'How I Work',
  process_subheading: 'A simple, transparent process that keeps you in the loop at every step.',
  faq_heading: 'Frequently Asked Questions',
  faq_subheading: 'The things people usually ask before we start working together.',
  cta_heading: "Let's build something great together",
  cta_text: 'Have a project in mind, or just a question? I am one message away — and I reply fast.',
};

/** Service cards — colourful, icon-led, three per row. */
const SERVICES = [
  { title: 'Web Development', text: 'Fast, responsive websites and web apps built with React, Django and modern tooling.', accent: 'accent-a' },
  { title: 'REST API & Backend', text: 'Clean, well-documented APIs, database design, authentication and business logic that scales.', accent: 'accent-b' },
  { title: 'Mobile Apps', text: 'Cross-platform iOS and Android apps with React Native, sharing logic with your web product.', accent: 'accent-c' },
  { title: 'UI / UX Implementation', text: 'Pixel-accurate interfaces, smooth animations and layouts that feel right on every screen.', accent: 'accent-d' },
  { title: 'Performance & SEO', text: 'Faster load times, accessibility fixes and on-page SEO so people actually find you.', accent: 'accent-e' },
  { title: 'Maintenance & Support', text: 'Ongoing updates, monitoring, bug fixes and new features after your product goes live.', accent: 'accent-f' },
];

/** The four-step delivery process shown as a numbered timeline. */
const PROCESS_STEPS = [
  { step: '01', title: 'Discover', text: 'We talk through your goal, users and constraints. You get a clear scope and a fixed quote.' },
  { step: '02', title: 'Design', text: 'Wireframes and a visual direction for the key screens, reviewed with you before any code.' },
  { step: '03', title: 'Build', text: 'I develop in milestone-sized chunks, so you see working software early and often.' },
  { step: '04', title: 'Launch & Support', text: 'Deployment, monitoring, and a support window for fixes and improvements after go-live.' },
];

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
  // Defensive: a non-array here (e.g. an HTML error document) used to throw on
  // `.find` and blank the whole page. `Array.isArray` keeps the render alive.
  const resumeList = Array.isArray(resumes) ? resumes : [];
  const primaryResume = resumeList.find((r) => r.is_primary) || resumeList[0];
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
            <div className={`card-vivid ${ACCENTS[i % ACCENTS.length]} glass rounded-2xl p-8 text-center`}>
              <span className={`icon-vivid ${ACCENTS[i % ACCENTS.length]} w-14 h-14 mx-auto mb-4`}>
                <s.icon size={26} />
              </span>
              <p className="text-4xl font-extrabold gradient-text-animated">{s.value}+</p>
              <p className="text-muted mt-2 font-mono text-sm">{s.label}</p>
            </div>
          </Reveal>
        ))}
      </section>

      {/* About preview — photo beside the text so the section has a real face
          rather than being a lone paragraph. Stacks photo-first on mobile. */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <div className="grid md:grid-cols-[280px_1fr] gap-10 lg:gap-14 items-center">
          <Reveal>
            <div className="mx-auto w-56 md:w-full max-w-[280px]">
              <div className="avatar-ring hero-gradient rounded-3xl p-1">
                <div className="aspect-square rounded-3xl bg-darkCard overflow-hidden flex items-center justify-center">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={profile?.full_name || 'Profile photo'}
                      className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-muted">
                      <User size={44} />
                      <span className="text-[10px] font-mono uppercase tracking-widest">
                        Add photo in admin → Profile
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Name + role under the photo, so the image is clearly "me". */}
              <div className="text-center mt-5">
                <p className="font-heading font-bold text-lg">
                  {profile?.full_name || 'Your Name'}
                </p>
                <p className="text-accent font-mono text-xs mt-1">
                  {content.hero_roles?.split(',')[0]?.trim() || 'Full Stack Developer'}
                </p>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.12}>
            <h2 className="text-3xl font-bold mb-2">{content.about_heading}</h2>
            <span className="headline-bar mb-5" />
            {/* whitespace-pre-line keeps the paragraph breaks typed in the
                admin's Frontend Content editor. */}
            <p className="text-muted leading-relaxed mb-6 whitespace-pre-line">
              {content.about_preview}
            </p>

            {/* A few concrete facts, pulled live from the profile, so the
                section answers "who is this?" at a glance. */}
            <div className="flex flex-wrap gap-x-6 gap-y-3 mb-6 text-sm">
              {profile?.location && (
                <span className="flex items-center gap-2 text-light/90">
                  <MapPin size={16} className="text-accent shrink-0" />
                  {profile.location}
                </span>
              )}
              {profile?.years_experience > 0 && (
                <span className="flex items-center gap-2 text-light/90">
                  <Briefcase size={16} className="text-accent shrink-0" />
                  {profile.years_experience}+ years experience
                </span>
              )}
              <span className="flex items-center gap-2 text-light/90">
                <FolderGit2 size={16} className="text-accent shrink-0" />
                {projects.length} projects delivered
              </span>
            </div>

            <Link
              to="/about"
              className="inline-flex items-center gap-2 rounded-full px-6 py-3 border-white/20 text-accent font-semibold text-sm hover:border-accent hover:scale-105 transition-transform"
            >
              Read full story <ArrowRight size={15} />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* What I Do — fills the page with concrete offering, not just headings. */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <Reveal>
          <h2 className="text-3xl font-bold mb-2">{content.services_heading}</h2>
          <span className="headline-bar mb-3" />
          <p className="text-muted max-w-2xl mb-8">{content.services_subheading}</p>
        </Reveal>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {SERVICES.map((s, i) => (
            <Reveal key={s.title} delay={i * 0.06}>
              <div className={`card-vivid ${s.accent} h-full bg-white/5 backdrop-blur-xl border rounded-2xl p-6 overflow-hidden relative`}>
                <span className={`icon-vivid ${s.accent} w-11 h-11 mb-4 text-xs font-bold`}>
                  {s.step || String(i + 1).padStart(2, '0')}
                </span>
                <p className="font-bold text-lg mb-2 relative z-10">{s.title}</p>
                <p className="text-muted text-sm leading-relaxed relative z-10">{s.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Skills preview */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <Reveal>
          <h2 className="text-3xl font-bold mb-6">{content.skills_heading}</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {skills.map((s, i) => (
              <div key={s.id} className={`card-lift ${ACCENTS[i % ACCENTS.length]} glass rounded-xl p-4 text-center flex items-center justify-center gap-2`}>
                <span className={`icon-vivid ${ACCENTS[i % ACCENTS.length]} w-7 h-7 text-xs font-bold`}>
                  {s.name.slice(0, 1).toUpperCase()}
                </span>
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
 <Link key={e.id} to={`/experience#exp-${e.id}`} className={`card-vivid ${ACCENTS[i % ACCENTS.length]} relative bg-white/5 backdrop-blur-xl border rounded-2xl p-6 overflow-hidden block`}>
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
 <Link key={p.id} to={`/projects#project-${p.id}`} className={`card-vivid ${ACCENTS[i % ACCENTS.length]} relative bg-white/5 backdrop-blur-xl border rounded-2xl p-6 overflow-hidden block`}>
    <div className="absolute -top-8 -right-8 w-28 h-28 bg-primary/20 rounded-full blur-2xl" />
    <div className="relative z-10">
      <div className="flex items-center justify-between mb-3">
        <span className="font-mono text-accent text-xs">{String(i + 1).padStart(2, '0')}</span>
        <span className={`text-[10px] font-mono uppercase px-2.5 py-1 rounded-full border ${
          (p.project_type || 'web') === 'app'
            ? 'border-cyan/40 text-cyan'
            : 'border-accent/40 text-accent'
        }`}>
          {(p.project_type || 'web') === 'app' ? 'App' : 'Web'}
        </span>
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

      {/* How I Work — numbered process timeline. */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <Reveal>
          <h2 className="text-3xl font-bold mb-2">{content.process_heading}</h2>
          <span className="headline-bar mb-3" />
          <p className="text-muted max-w-2xl mb-8">{content.process_subheading}</p>
        </Reveal>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
          {PROCESS_STEPS.map((p, i) => (
            <Reveal key={p.step} delay={i * 0.08}>
              <div className={`card-lift ${ACCENTS[i % ACCENTS.length]} glass rounded-2xl p-6 h-full`}>
                <p className="font-mono text-3xl font-extrabold gradient-text-animated mb-3">{p.step}</p>
                <p className="font-bold mb-2">{p.title}</p>
                <p className="text-muted text-sm leading-relaxed">{p.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Achievements preview */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <Reveal>
          <h2 className="text-3xl font-bold mb-6">{content.achievements_heading}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {certs.map((c) => (
  <Link key={c.id} to={`/achievements#cert-${c.id}`} className={`card-lift ${ACCENTS[certs.indexOf(c) % ACCENTS.length]} glass rounded-xl p-4 block`}>
    <p className="font-bold">{c.title}</p>
    <p className="text-muted text-sm">{c.date}</p>
  </Link>
))}
          </div>
          <Link to="/achievements" className="inline-block mt-6 text-accent font-mono text-sm hover:underline">See all →</Link>
        </Reveal>
      </section>

      {/* FAQs — dynamic, colourful, tap-to-expand accordion. */}
      <FaqSection
        heading={content.faq_heading}
        subheading={content.faq_subheading}
      />

      {/* Closing call to action so the page ends on an invitation, not a list. */}
      <section className="max-w-5xl mx-auto px-6 py-16">
        <Reveal>
          <div className="card-vivid accent-a relative overflow-hidden rounded-3xl p-10 md:p-14 text-center bg-white/5 backdrop-blur-xl border">
            <div className="absolute -top-16 -left-16 w-56 h-56 bg-primary/25 rounded-full blur-3xl" />
            <div className="absolute -bottom-16 -right-16 w-56 h-56 bg-secondary/25 rounded-full blur-3xl" />
            <div className="relative z-10">
              <h2 className="text-3xl md:text-4xl font-extrabold mb-3 gradient-text-animated">
                {content.cta_heading}
              </h2>
              <p className="text-muted max-w-xl mx-auto mb-7">{content.cta_text}</p>
              <div className="flex flex-wrap gap-3 justify-center">
                <Link
                  to="/contact"
                  className="rounded-full px-7 py-3 bg-gradient-to-r from-primary to-secondary text-white font-bold shadow-lg hover:scale-105 active:scale-95 transition-transform"
                >
                  Send a message
                </Link>
                <Link
                  to="/projects"
                  className="rounded-full px-7 py-3 border-white/20 font-bold hover:border-accent hover:text-accent transition-colors"
                >
                  See my work
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
