import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Hero from '../components/Hero';
import Reveal from '../components/Reveal';
import FaqSection from '../components/FaqSection';
import api, { API_BASE } from '../api/axios';
import useSiteContent from '../hooks/useSiteContent';
import usePrimaryResume from '../hooks/usePrimaryResume';
import { Briefcase, FolderGit2, Users, User, MapPin, ArrowRight } from 'lucide-react';
import ctaWorkspaceImg from '../assets/cta_developer_workspace.jpg';

/** Vivid accent classes (index.css) cycled across the preview cards. */
const ACCENTS = ['accent-a', 'accent-b', 'accent-c', 'accent-d', 'accent-e', 'accent-f'];

const HOME_DEFAULTS = {
  hero_eyebrow: 'Welcome to my portfolio',
  hero_greeting: "Hi, I'm",
  hero_name: 'Kesh Kumar',
  hero_roles: 'Full Stack Developer,Angular & React Developer,Python (Django) & MySQL,React Native Developer',
  hero_description: 'Full Stack Developer with 2 years of hands-on experience (including a 6-month internship) building and maintaining production web and mobile apps using Angular, React, React Native, TypeScript, Python (Django) and MySQL.',
  about_heading: 'About Me',
  about_preview: "Full Stack Developer with 2 years of hands-on experience, including a 6-month internship, building and maintaining production web and mobile applications across government, automotive, real estate, healthcare, education and insurance.\n\nCurrently at Vartulz Technologies working across 5 live client projects (Carsauda web and mobile, EBCAS, Workians, IPL QR and Bimabachat) and Python automation for 8 insurer portals, following a 6-month internship at Urgent IT Solution where I built 4 client websites from scratch.",
  skills_heading: 'Skills',
  experience_heading: 'Experience',
  projects_heading: 'Projects',
  achievements_heading: 'Achievements',
  services_heading: 'What I Do',
  services_subheading: 'Core engineering areas across web, mobile, backend, automation and testing.',
  process_heading: 'How I Work',
  process_subheading: 'Practical engineering workflow from requirements to tested production releases.',
  faq_heading: 'Frequently Asked Questions',
  faq_subheading: 'Common questions about my experience, tech stack and recent projects.',
  cta_heading: "Let's build something reliable together",
  cta_text: 'Looking for a Full Stack Developer or want to discuss a project? Feel free to reach out.',
};

/** Service cards — aligned with verified skills and production work. */
const SERVICES = [
  { title: 'Web Apps (Angular & React)', text: 'Production web applications, dashboards and responsive UIs built with Angular, React, TypeScript, HTML5 and CSS3.', accent: 'accent-a' },
  { title: 'Backend & MySQL', text: 'REST API integration, database workflows and backend logic using Python (Django), PHP and MySQL.', accent: 'accent-b' },
  { title: 'Mobile Apps (React Native)', text: 'Cross-platform Android apps built with React Native and connected to live APIs, including bidding screens and APK builds.', accent: 'accent-c' },
  { title: 'Python Automation', text: 'Browser automation, web scraping, mail-server OTP retrieval and scheduled policy/document downloads.', accent: 'accent-d' },
  { title: 'Testing & Deployment', text: 'Manual and Playwright UI validation, Postman API testing, GitLab branch workflows, cPanel and Render deployments.', accent: 'accent-e' },
  { title: 'On-Page SEO & Support', text: 'Keyword optimization, robots.txt, on-page fixes, social media management and production bug resolution.', accent: 'accent-f' },
];

/** Four-step engineering workflow used on client and product builds. */
const PROCESS_STEPS = [
  { step: '01', title: 'Understand Scope', text: 'Break down the user workflow, API contracts, database structure and edge cases before coding.' },
  { step: '02', title: 'Build UI & APIs', text: 'Implement responsive Angular, React or React Native screens connected to Python (Django), PHP and MySQL APIs.' },
  { step: '03', title: 'Test & Validate', text: 'Verify APIs with Postman and validate user flows through manual and Playwright testing to catch issues early.' },
  { step: '04', title: 'Deploy & Maintain', text: 'Ship via GitLab, cPanel or Render, monitor live behavior and resolve day-to-day production issues quickly.' },
];

export default function Home() {
  const content = useSiteContent('home', HOME_DEFAULTS);
  const [projects, setProjects] = useState([]);
  const [skills, setSkills] = useState([]);
  const [experience, setExperience] = useState([]);
  const [certs, setCerts] = useState([]);
  const [profile, setProfile] = useState(null);
  const { resumeUrl, resumeTitle } = usePrimaryResume();

  useEffect(() => {
    api.get('/projects/').then((r) => setProjects(r.data)).catch(() => {});
    api.get('/skills/').then((r) => setSkills(r.data.slice(0, 6))).catch(() => {});
    api.get('/experience/').then((r) => setExperience(r.data.slice(0, 4))).catch(() => {});
    api.get('/certificates/').then((r) => setCerts(r.data.slice(0, 3))).catch(() => {});
    api.get('/profile/').then((r) => setProfile(r.data[0])).catch(() => {});
  }, []);

  const avatarUrl = profile?.avatar
    ? (profile.avatar.startsWith('http') ? profile.avatar : `${API_BASE.replace('/api', '')}${profile.avatar}`)
    : null;

  const stats = [
    { icon: Briefcase, label: 'Years of Experience', value: profile?.years_experience ?? 0 },
    { icon: FolderGit2, label: 'Projects Completed', value: projects.length },
    { icon: Users, label: 'Clients Satisfied', value: profile?.clients_satisfied ?? 0 },
  ];

  return (
    <div>
      <Hero content={content} avatarUrl={avatarUrl} resumeUrl={resumeUrl} resumeTitle={resumeTitle} />

      {/* Stats */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-7 sm:py-10 grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-6">
        {stats.map((s, i) => (
          <Reveal key={s.label} delay={i * 0.1}>
            <div className={`card-vivid ${ACCENTS[i % ACCENTS.length]} glass rounded-2xl p-6 sm:p-8 text-center`}>
              <span className={`icon-vivid ${ACCENTS[i % ACCENTS.length]} w-14 h-14 mx-auto mb-4`}>
                <s.icon size={26} />
              </span>
              <p className="text-3xl sm:text-4xl font-extrabold gradient-text-animated">{s.value}+</p>
              <p className="text-muted mt-2 font-mono text-sm">{s.label}</p>
            </div>
          </Reveal>
        ))}
      </section>

      {/* About preview — photo beside the text so the section has a real face
          rather than being a lone paragraph. Stacks photo-first on mobile. */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-7 sm:py-10">
        <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] lg:grid-cols-[280px_1fr] gap-8 lg:gap-14 items-center">
          <Reveal>
            <div className="mx-auto w-52 sm:w-56 md:w-full max-w-[280px]">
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
                  {profile?.full_name || 'Kesh Kumar'}
                </p>
                <p className="text-accent font-mono text-xs mt-1">
                  {content.hero_roles?.split(',')[0]?.trim() || 'Full Stack Developer'}
                </p>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.12}>
            <h2 className="text-2xl sm:text-3xl font-bold mb-2">{content.about_heading}</h2>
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
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-7 sm:py-10">
        <Reveal>
          <h2 className="text-2xl sm:text-3xl font-bold mb-2">{content.services_heading}</h2>
          <span className="headline-bar mb-3" />
          <p className="text-muted max-w-2xl mb-6">{content.services_subheading}</p>
        </Reveal>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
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
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-7 sm:py-10">
        <Reveal>
          <h2 className="text-2xl sm:text-3xl font-bold mb-5">{content.skills_heading}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
            {skills.map((s, i) => (
              <div key={s.id} className={`card-lift ${ACCENTS[i % ACCENTS.length]} glass rounded-xl p-3.5 sm:p-4 text-center flex items-center justify-center gap-2 min-w-0`}>
                <span className={`icon-vivid ${ACCENTS[i % ACCENTS.length]} w-7 h-7 text-xs font-bold shrink-0`}>
                  {s.name.slice(0, 1).toUpperCase()}
                </span>
                <p className="font-semibold text-sm sm:text-base truncate">{s.name}</p>
              </div>
            ))}
          </div>
          <Link to="/skills" className="inline-block mt-5 text-accent font-mono text-sm hover:underline">See all skills →</Link>
        </Reveal>
      </section>

      {/* Experience preview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-7 sm:py-10">
        <Reveal>
          <h2 className="text-2xl sm:text-3xl font-bold mb-6">{content.experience_heading}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {experience.map((e, i) => (
 <Link key={e.id} to={`/experience#exp-${e.id}`} className={`card-vivid ${ACCENTS[i % ACCENTS.length]} relative bg-white/5 backdrop-blur-xl border rounded-2xl p-5 sm:p-6 overflow-hidden block`}>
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
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-7 sm:py-10">
        <Reveal>
          <h2 className="text-2xl sm:text-3xl font-bold mb-5">{content.projects_heading}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {projects.slice(0, 4).map((p, i) => {
              const thumbSrc = p.thumbnail
                ? (p.thumbnail.startsWith('http') ? p.thumbnail : `${API_BASE.replace('/api', '')}${p.thumbnail}`)
                : null;
              return (
                <Link key={p.id} to={`/projects#project-${p.id}`} className={`group card-vivid ${ACCENTS[i % ACCENTS.length]} relative bg-white/5 backdrop-blur-xl border rounded-2xl overflow-hidden block`}>
                  <div className="absolute -top-8 -right-8 w-28 h-28 bg-primary/20 rounded-full blur-2xl" />
                  {thumbSrc ? (
                    <div className="relative z-10 aspect-[16/9] w-full overflow-hidden border-b border-white/10 bg-slate-950/60">
                      <img
                        src={thumbSrc}
                        alt={`${p.title} homepage preview`}
                        loading="lazy"
                        className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    </div>
                  ) : (
                    <div className="relative z-10 aspect-[16/9] w-full flex flex-col items-center justify-center gap-1.5 px-5 text-center border-b border-white/10 bg-gradient-to-br from-slate-900/90 via-darkCard to-slate-950">
                      <p className="text-sm font-semibold text-light/90">{p.title}</p>
                      <p className="text-[11px] font-mono text-muted">
                        Client website deployed on cPanel (domain offline)
                      </p>
                    </div>
                  )}
                  <div className="relative z-10 p-6">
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
              );
            })}
          </div>
          <Link to="/projects" className="inline-block mt-6 text-accent font-mono text-sm hover:underline">All projects →</Link>
        </Reveal>
      </section>

      {/* How I Work — numbered process timeline. */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-7 sm:py-10">
        <Reveal>
          <h2 className="text-2xl sm:text-3xl font-bold mb-2">{content.process_heading}</h2>
          <span className="headline-bar mb-3" />
          <p className="text-muted max-w-2xl mb-6">{content.process_subheading}</p>
        </Reveal>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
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
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-7 sm:py-10">
        <Reveal>
          <h2 className="text-2xl sm:text-3xl font-bold mb-5">{content.achievements_heading}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {certs.map((c, idx) => {
              const certImg = c.image
                ? (c.image.startsWith('http') ? c.image : `${API_BASE.replace('/api', '')}${c.image}`)
                : null;
              return (
                <Link
                  key={c.id}
                  to={`/achievements#cert-${c.id}`}
                  className={`group card-vivid ${ACCENTS[idx % ACCENTS.length]} glass rounded-2xl overflow-hidden block border`}
                >
                  {certImg && (
                    <div className="aspect-[16/10] w-full overflow-hidden border-b border-white/10 bg-slate-950/60">
                      <img
                        src={certImg}
                        alt={c.title}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                  )}
                  <div className="p-4 sm:p-5">
                    <p className="font-bold text-base sm:text-lg leading-snug">{c.title}</p>
                    {c.description && (
                      <p className="text-accent text-xs font-medium mt-1">{c.description}</p>
                    )}
                    <p className="text-muted text-xs font-mono mt-1.5">{c.date}</p>
                  </div>
                </Link>
              );
            })}
          </div>
          <Link to="/achievements" className="inline-block mt-6 text-accent font-mono text-sm hover:underline">See all →</Link>
        </Reveal>
      </section>

      {/* FAQs — dynamic, colourful, tap-to-expand accordion. */}
      <FaqSection
        heading={content.faq_heading}
        subheading={content.faq_subheading}
      />

      {/* Closing call to action with top developer workspace image so there is no blank void above it. */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 pb-8 sm:pt-8 sm:pb-10">
        <Reveal>
          <div className="card-vivid accent-a relative overflow-hidden rounded-3xl bg-white/5 backdrop-blur-xl border">
            <div className="relative h-48 sm:h-64 md:h-72 w-full overflow-hidden border-b border-white/10 bg-gradient-to-br from-slate-900 via-darkCard to-indigo-950">
              <img
                src={ctaWorkspaceImg}
                alt="Full stack developer desk setup with ultrawide code display and architecture wireframes"
                loading="lazy"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center transition-transform duration-700 hover:scale-[1.02]"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-darkCard/90 via-darkCard/20 to-transparent" />
            </div>

            <div className="relative px-6 pb-8 pt-6 sm:px-10 sm:pb-10 sm:pt-7 text-center">
              <div className="absolute -bottom-16 -right-16 w-56 h-56 bg-secondary/20 rounded-full blur-3xl pointer-events-none" />
              <div className="relative z-10">
                <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold mb-3 gradient-text-animated">
                  {content.cta_heading}
                </h2>
                <p className="text-muted max-w-xl mx-auto mb-6">{content.cta_text}</p>
                <div className="flex flex-wrap gap-3 justify-center">
                  <Link
                    to="/contact"
                    className="rounded-full px-7 py-3 bg-gradient-to-r from-primary to-secondary text-white font-bold shadow-lg hover:scale-105 active:scale-95 transition-transform"
                  >
                    Send a message
                  </Link>
                  <Link
                    to="/projects"
                    className="rounded-full px-7 py-3 border border-white/20 font-bold hover:border-accent hover:text-accent transition-colors"
                  >
                    See my work
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
