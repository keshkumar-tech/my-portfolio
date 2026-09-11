import { useEffect, useState } from 'react';
import Tilt from 'react-parallax-tilt';
import Reveal from '../components/Reveal';
import api, { API_BASE } from '../api/axios';
import useSiteContent from '../hooks/useSiteContent';
import { User } from 'lucide-react';

const ABOUT_DEFAULTS = {
  page_heading: 'About Me',
  intro_line: 'I am a Full Stack Developer',
  paragraph_1: "I'm a passionate Full Stack Developer with hands-on experience building modern, scalable web applications using React, Django, and MySQL. I enjoy turning complex problems into clean, intuitive digital products — from pixel-perfect interfaces to robust backend architecture.",
  paragraph_2: "My approach blends strong engineering fundamentals with an eye for design, ensuring every project I ship is both performant and a pleasure to use. I'm constantly exploring new tools and best practices to stay ahead of the curve in a fast-moving industry.",
  paragraph_3: "Beyond code, I care deeply about collaboration, clear communication, and delivering real value to the people I build for — whether that's a startup founder, a small business, or a large team.",
};

export default function About() {
  const content = useSiteContent('about', ABOUT_DEFAULTS);
  const [profile, setProfile] = useState(null);
  useEffect(() => { api.get('/profile/').then((r) => setProfile(r.data[0])).catch(() => {}); }, []);

  const avatarUrl = profile?.avatar
    ? (profile.avatar.startsWith('http') ? profile.avatar : `${API_BASE.replace('/api', '')}${profile.avatar}`)
    : null;

  return (
    <div className="max-w-7xl mx-auto px-6 pt-32 pb-20 grid md:grid-cols-2 gap-16 items-start">
      <Reveal>
        <Tilt tiltMaxAngleX={8} tiltMaxAngleY={8}>
          <div className="hero-gradient rounded-3xl p-1">
            <div className="rounded-3xl bg-darkCard p-10 flex flex-col items-center text-center">
              <div className="w-40 h-40 rounded-full bg-white/10 mb-6 overflow-hidden flex items-center justify-center text-muted font-mono">
                {avatarUrl ? <img src={avatarUrl} alt={profile?.full_name} className="w-full h-full object-cover" /> : <User size={48} />}
              </div>
              <h2 className="text-2xl font-bold">{profile?.full_name || 'Your Name'}</h2>
              <p className="text-accent font-mono mt-2">{content.intro_line}</p>
            </div>
          </div>
        </Tilt>
      </Reveal>

      <Reveal delay={0.15}>
        <h1 className="text-3xl md:text-4xl font-bold mb-6">{content.page_heading}</h1>
        <div className="space-y-4 text-muted leading-relaxed">
          <p>{content.paragraph_1}</p>
          <p>{content.paragraph_2}</p>
          <p>{content.paragraph_3}</p>
        </div>
      </Reveal>
    </div>
  );
}