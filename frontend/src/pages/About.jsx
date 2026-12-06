import { useEffect, useState } from 'react';
import Tilt from 'react-parallax-tilt';
import Reveal from '../components/Reveal';
import api, { API_BASE } from '../api/axios';
import useSiteContent from '../hooks/useSiteContent';
import usePrimaryResume from '../hooks/usePrimaryResume';
import ResumeDownloadModal from '../components/ResumeDownloadModal';
import { User, MapPin, Phone, Briefcase, Code2, Coffee, Rocket, Download } from 'lucide-react';

const ABOUT_DEFAULTS = {
  page_heading: 'About Me',
  intro_line: 'Full Stack Developer | Angular, React, Python (Django), MySQL',
  paragraph_1: "I'm Kesh Kumar, a Full Stack Developer with 2 years of hands-on experience (including a 6-month internship) building and maintaining production web and mobile applications using Angular, React, React Native, TypeScript, Python (Django), PHP and MySQL.",
  paragraph_2: "At Vartulz Technologies Pvt. Ltd. (Mar 2025 – Present), I work across 5 live client projects — Carsauda (web & mobile, 1.3 lakh+ vehicle listings and 880+ individual users), EBCAS Government Portal, Workians Reality, IPL QR Code System and Bimabachat — validating features with manual and Playwright testing, shipping via GitLab branch workflows, and building Python automation for 8 insurer portals handling 40–50 scheduled downloads daily.",
  paragraph_3: "Previously, during my 6-month internship at Urgent IT Solution (Apr 2024 – Oct 2024), I built 4 client websites from scratch (Novovita Healthcare, Envirowrap, Clean Tree and Colour Tribe) deployed on cPanel, and handled on-page SEO that ranked the company site in the top 3 for 'best website designing company in Noida'. I completed my B.Tech in Computer Science and Engineering from AKTU, Lucknow in 2025 (CGPA: 7.99).",
  highlights_heading: 'What I Bring to the Table',
  focus_heading: 'Currently Focused On',
  focus_text: 'Building production features in Angular, React, React Native and Python (Django) with MySQL, improving UI reliability through manual and Playwright testing, and maintaining automated insurer portal workflows.',
  availability: 'Full Stack Developer · Faridabad, Haryana',
};

/** Concrete strengths backed directly by resume experience. */
const HIGHLIGHTS = [
  { icon: Code2, title: 'Web & Mobile Stack', text: 'Hands-on with Angular, React, React Native, TypeScript, Python (Django), PHP and MySQL across live client apps.', accent: 'accent-a' },
  { icon: Rocket, title: 'Python Automation', text: 'Built browser scraping, mail-server OTP retrieval and scheduled downloads for 8 insurer portals.', accent: 'accent-b' },
  { icon: Briefcase, title: 'Testing & Production Fixes', text: 'Validate features with Postman, manual and Playwright testing, and resolve day-to-day production bugs.', accent: 'accent-c' },
  { icon: Coffee, title: 'Git & Deployment Ready', text: 'Experienced with Git, GitHub, GitLab branch deployment workflows, cPanel hosting, Render and on-page SEO.', accent: 'accent-d' },
];

export default function About() {
  const content = useSiteContent('about', ABOUT_DEFAULTS);
  const [profile, setProfile] = useState(null);
  const [confirmResume, setConfirmResume] = useState(false);
  const { resumeUrl, resumeTitle } = usePrimaryResume();
  useEffect(() => { api.get('/profile/').then((r) => setProfile(r.data[0])).catch(() => {}); }, []);

  const avatarUrl = profile?.avatar
    ? (profile.avatar.startsWith('http') ? profile.avatar : `${API_BASE.replace('/api', '')}${profile.avatar}`)
    : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-24 md:pt-28 pb-10 sm:pb-12">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 items-start mb-10 sm:mb-12">
      <Reveal>
        <Tilt tiltMaxAngleX={8} tiltMaxAngleY={8}>
          <div className="avatar-ring hero-gradient rounded-3xl p-1">
            <div className="rounded-3xl bg-darkCard p-6 sm:p-10 flex flex-col items-center text-center">
              <div className="w-32 h-32 sm:w-40 sm:h-40 rounded-full bg-white/10 mb-5 sm:mb-6 overflow-hidden flex items-center justify-center text-muted font-mono transition-transform duration-500 hover:scale-105">
                {avatarUrl ? <img src={avatarUrl} alt={profile?.full_name} className="w-full h-full object-cover" /> : <User size={48} />}
              </div>
              <h2 className="text-2xl font-bold">{profile?.full_name || 'Kesh Kumar'}</h2>
              <p className="text-accent font-mono text-sm sm:text-base mt-2">{content.intro_line}</p>

              {/* Contact facts so the card is not mostly empty space. */}
              <div className="mt-5 space-y-2 w-full text-sm text-muted">
                <div className="flex items-center justify-center gap-2">
                  <MapPin size={15} className="text-accent shrink-0" />
                  <span>{profile?.location || 'Faridabad, Haryana'}</span>
                </div>
                {(profile?.phone || true) && (
                  <div className="flex items-center justify-center gap-2">
                    <Phone size={15} className="text-accent shrink-0" />
                    <span>{profile?.phone || '+91 9569648077'}</span>
                  </div>
                )}
              </div>

              <span className="mt-5 text-[11px] font-mono uppercase tracking-widest px-3 py-1.5 rounded-full bg-green-500/15 text-green-400">
                {content.availability}
              </span>

              {resumeUrl && (
                <button
                  type="button"
                  onClick={() => setConfirmResume(true)}
                  className="btn-vivid accent-a mt-5 inline-flex items-center gap-2 rounded-full px-5 py-2.5 bg-gradient-to-r from-primary to-secondary text-white text-sm font-bold shadow-lg shadow-primary/25 hover:scale-105 active:scale-95 transition-transform"
                >
                  <Download size={15} /> Download Resume
                </button>
              )}
            </div>
          </div>
        </Tilt>
      </Reveal>

      <Reveal delay={0.15}>
        <h1 className="text-3xl md:text-4xl font-bold mb-2">{content.page_heading}</h1>
        <span className="headline-bar mb-6" />
        <div className="space-y-4 text-muted leading-relaxed mb-8">
          <p>{content.paragraph_1}</p>
          <p>{content.paragraph_2}</p>
          <p>{content.paragraph_3}</p>
        </div>

        {/* Currently focused on — gives the page a "now" section. */}
        <div className="glass rounded-2xl p-5">
          <p className="font-bold mb-1.5">{content.focus_heading}</p>
          <p className="text-muted text-sm leading-relaxed">{content.focus_text}</p>
        </div>
      </Reveal>
      </div>

      {/* What I Bring — colourful strength cards. */}
      <section>
        <Reveal>
          <h2 className="text-3xl font-bold mb-2">{content.highlights_heading}</h2>
          <span className="headline-bar mb-8" />
        </Reveal>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {HIGHLIGHTS.map((h, i) => (
            <Reveal key={h.title} delay={i * 0.07}>
              <div className={`card-vivid ${h.accent} h-full bg-white/5 backdrop-blur-xl border rounded-2xl p-6 relative overflow-hidden`}>
                <span className={`icon-vivid ${h.accent} w-11 h-11 mb-4`}>
                  <h.icon size={20} />
                </span>
                <p className="font-bold mb-2 relative z-10">{h.title}</p>
                <p className="text-muted text-sm leading-relaxed relative z-10">{h.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <ResumeDownloadModal
        open={confirmResume}
        onClose={() => setConfirmResume(false)}
        resumeUrl={resumeUrl}
        resumeTitle={resumeTitle}
      />
    </div>
  );
}