import { TypeAnimation } from 'react-type-animation';
import { motion } from 'framer-motion';
import Tilt from 'react-parallax-tilt';
import { Link } from 'react-router-dom';
import { ArrowRight, Download, User } from 'lucide-react';

export default function Hero({ content = {}, avatarUrl, resumeUrl }) {
  const typingOptions = (content.hero_roles || 'Full Stack Developer,React Specialist,Django Developer')
    .split(',').map((s) => s.trim()).filter(Boolean);
  const typingSequence = typingOptions.flatMap((role) => [role, 2000]);

  return (
    <section className="relative min-h-screen flex items-center pt-24 px-6 overflow-hidden">
      <div className="float-slow absolute -top-32 -left-32 w-96 h-96 bg-primary/30 rounded-full blur-3xl" />
      <div className="float-slower absolute -bottom-32 -right-32 w-96 h-96 bg-secondary/30 rounded-full blur-3xl" />
      <div className="halo-pulse absolute top-1/3 right-1/4 w-56 h-56 bg-cyan/20 rounded-full blur-3xl" />

      <div className="max-w-7xl mx-auto grid md:grid-cols-2 gap-12 items-center relative z-10">
        <motion.div initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.7 }}>
          <p className="font-mono text-accent text-sm mb-4 uppercase tracking-widest">{content.hero_eyebrow || 'Welcome to my portfolio'}</p>
          <h1 className="text-4xl md:text-6xl font-extrabold leading-tight mb-4">
            {content.hero_greeting || "Hi, I'm"} <span className="gradient-text-animated">{content.hero_name || 'Your Name'}</span>
          </h1>
          <h2 className="text-2xl md:text-3xl font-bold text-light/90 mb-6">
            <TypeAnimation
              key={typingOptions.join('|')}
              sequence={typingSequence}
              wrapper="span"
              speed={50}
              repeat={Infinity}
            />
          </h2>
          <p className="text-muted max-w-lg mb-8">
            {content.hero_description || 'I build fast, scalable, and beautiful web applications from front to back — turning ideas into polished digital products.'}
          </p>
          <div className="flex flex-wrap gap-4">
            <Link to="/projects" className="btn-vivid accent-a flex items-center gap-2 rounded-full px-6 py-3 bg-gradient-to-r from-primary to-secondary text-white font-bold shadow-lg shadow-primary/30 hover:scale-105 active:scale-95 transition-transform">
              View Projects <ArrowRight size={18} />
            </Link>
            {resumeUrl && (
              <a href={resumeUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-full px-6 py-3 border border-white/20 backdrop-blur hover:border-accent hover:text-accent transition-colors">
                <Download size={18} /> Download Resume
              </a>
            )}
          </div>
        </motion.div>

        <Tilt glareEnable={true} glareMaxOpacity={0.2} tiltMaxAngleX={10} tiltMaxAngleY={10} className="mx-auto">
          <div className="avatar-ring w-72 h-72 md:w-96 md:h-96 rounded-3xl hero-gradient p-1">
            <div className="w-full h-full rounded-3xl bg-darkCard overflow-hidden flex items-center justify-center text-muted font-mono">
              {avatarUrl ? (
                <img src={avatarUrl} alt={content.hero_name || 'Profile'} className="w-full h-full object-cover" />
              ) : (
                <User size={64} className="text-muted" />
              )}
            </div>
          </div>
        </Tilt>
      </div>
    </section>
  );
}