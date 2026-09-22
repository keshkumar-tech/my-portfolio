import { useEffect, useState } from 'react';
import Tilt from 'react-parallax-tilt';
import Reveal from '../components/Reveal';
import api, { API_BASE } from '../api/axios';
import useSiteContent from '../hooks/useSiteContent';
import { User, MapPin, Mail, Phone, Briefcase, Code2, Coffee, Rocket } from 'lucide-react';

const ABOUT_DEFAULTS = {
  page_heading: 'About Me',
  intro_line: 'I am a Full Stack Developer',
  paragraph_1: "I'm a passionate Full Stack Developer with hands-on experience building modern, scalable web applications using React, Django, and MySQL. I enjoy turning complex problems into clean, intuitive digital products — from pixel-perfect interfaces to robust backend architecture.",
  paragraph_2: "My approach blends strong engineering fundamentals with an eye for design, ensuring every project I ship is both performant and a pleasure to use. I'm constantly exploring new tools and best practices to stay ahead of the curve in a fast-moving industry.",
  paragraph_3: "Beyond code, I care deeply about collaboration, clear communication, and delivering real value to the people I build for — whether that's a startup founder, a small business, or a large team.",
  highlights_heading: 'What I Bring to the Table',
  focus_heading: 'Currently Focused On',
  focus_text: 'Building fast, accessible web products with React and Django, sharpening my TypeScript and testing skills, and taking on freelance projects where I can own the whole stack.',
  availability: 'Open to freelance projects and full-time roles.',
};

/** Concrete strengths — replaced the bare paragraphs with scannable cards. */
const HIGHLIGHTS = [
  { icon: Code2, title: 'Full Stack Delivery', text: 'I own features end to end — UI, API, database and deployment — so nothing falls between the cracks.', accent: 'accent-a' },
  { icon: Rocket, title: 'Built for Performance', text: 'Fast load times, lean bundles and sensible caching are defaults, not afterthoughts.', accent: 'accent-b' },
  { icon: Briefcase, title: 'Business-Minded', text: 'I ask why before how, so the software solves the real problem rather than the stated one.', accent: 'accent-c' },
  { icon: Coffee, title: 'Easy to Work With', text: 'Clear updates, honest timelines and no jargon — you always know where the project stands.', accent: 'accent-d' },
];

export default function About() {
  const content = useSiteContent('about', ABOUT_DEFAULTS);
  const [profile, setProfile] = useState(null);
  useEffect(() => { api.get('/profile/').then((r) => setProfile(r.data[0])).catch(() => {}); }, []);

  const avatarUrl = profile?.avatar
    ? (profile.avatar.startsWith('http') ? profile.avatar : `${API_BASE.replace('/api', '')}${profile.avatar}`)
    : null;

  return (
    <div className="max-w-7xl mx-auto px-6 pt-32 pb-20">
      <div className="grid md:grid-cols-2 gap-16 items-start mb-20">
      <Reveal>
        <Tilt tiltMaxAngleX={8} tiltMaxAngleY={8}>
          <div className="avatar-ring hero-gradient rounded-3xl p-1">
            <div className="rounded-3xl bg-darkCard p-10 flex flex-col items-center text-center">
              <div className="w-40 h-40 rounded-full bg-white/10 mb-6 overflow-hidden flex items-center justify-center text-muted font-mono transition-transform duration-500 hover:scale-105">
                {avatarUrl ? <img src={avatarUrl} alt={profile?.full_name} className="w-full h-full object-cover" /> : <User size={48} />}
              </div>
              <h2 className="text-2xl font-bold">{profile?.full_name || 'Your Name'}</h2>
              <p className="text-accent font-mono mt-2">{content.intro_line}</p>

              {/* Contact facts so the card is not mostly empty space. */}
              <div className="mt-5 space-y-2 w-full text-sm text-muted">
                <div className="flex items-center justify-center gap-2">
                  <MapPin size={15} className="text-accent shrink-0" />
                  <span>{profile?.location || 'India'}</span>
                </div>
                {(profile?.phone || true) && (
                  <div className="flex items-center justify-center gap-2">
                    <Phone size={15} className="text-accent shrink-0" />
                    <span>{profile?.phone || '+91 95696 48077'}</span>
                  </div>
                )}
              </div>

              <span className="mt-5 text-[11px] font-mono uppercase tracking-widest px-3 py-1.5 rounded-full bg-green-500/15 text-green-400">
                {content.availability}
              </span>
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
    </div>
  );
}