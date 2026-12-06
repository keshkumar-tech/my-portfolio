import { useState } from 'react';
import { TypeAnimation } from 'react-type-animation';
import { motion } from 'framer-motion';
import Tilt from 'react-parallax-tilt';
import { Link } from 'react-router-dom';
import { ArrowRight, Download, User } from 'lucide-react';
import ResumeDownloadModal from './ResumeDownloadModal';

export default function Hero({ content = {}, avatarUrl, resumeUrl, resumeTitle }) {
  const [confirmResume, setConfirmResume] = useState(false);
  const typingOptions = (content.hero_roles || 'Full Stack Developer,Angular & React Developer,Python (Django) & MySQL,React Native Developer')
    .split(',').map((s) => s.trim()).filter(Boolean);
  const typingSequence = typingOptions.flatMap((role) => [role, 2000]);

  return (
    <section className="relative min-h-[calc(100vh-4.5rem)] lg:min-h-[600px] lg:max-h-[820px] flex items-center pt-24 pb-8 md:pt-28 md:pb-10 px-4 sm:px-6 overflow-hidden">
      <div className="float-slow absolute -top-32 -left-32 w-72 sm:w-96 h-72 sm:h-96 bg-primary/30 rounded-full blur-3xl" />
      <div className="float-slower absolute -bottom-32 -right-32 w-72 sm:w-96 h-72 sm:h-96 bg-secondary/30 rounded-full blur-3xl" />
      <div className="halo-pulse absolute top-1/3 right-1/4 w-44 sm:w-56 h-44 sm:h-56 bg-cyan/20 rounded-full blur-3xl" />

      <div className="w-full max-w-7xl mx-auto grid md:grid-cols-2 gap-10 lg:gap-12 items-center relative z-10">
        <motion.div initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.7 }} className="min-w-0">
          <p className="font-mono text-accent text-xs sm:text-sm mb-4 uppercase tracking-widest">{content.hero_eyebrow || 'Welcome to my portfolio'}</p>
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold leading-tight mb-4">
            {content.hero_greeting || "Hi, I'm"} <span className="gradient-text-animated">{content.hero_name || 'Kesh Kumar'}</span>
          </h1>
          <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-light/90 mb-5 min-h-[2rem]">
            <TypeAnimation
              key={typingOptions.join('|')}
              sequence={typingSequence}
              wrapper="span"
              speed={50}
              repeat={Infinity}
            />
          </h2>
          <p className="text-muted text-sm sm:text-base max-w-lg mb-8 leading-relaxed">
            {content.hero_description || 'Full Stack Developer with 2 years of hands-on experience (including a 6-month internship) building and maintaining production web and mobile apps using Angular, React, React Native, TypeScript, Python (Django) and MySQL.'}
          </p>
          <div className="flex flex-wrap gap-3 sm:gap-4">
            <Link to="/projects" className="btn-vivid accent-a flex items-center gap-2 rounded-full px-5 sm:px-6 py-3 bg-gradient-to-r from-primary to-secondary text-white text-sm sm:text-base font-bold shadow-lg shadow-primary/30 hover:scale-105 active:scale-95 transition-transform">
              View Projects <ArrowRight size={18} />
            </Link>
            {resumeUrl && (
              <button
                type="button"
                onClick={() => setConfirmResume(true)}
                className="flex items-center gap-2 rounded-full px-5 sm:px-6 py-3 border border-white/20 backdrop-blur hover:border-accent hover:text-accent transition-colors text-sm sm:text-base"
              >
                <Download size={18} /> Download Resume
              </button>
            )}
          </div>
        </motion.div>

        <Tilt glareEnable={true} glareMaxOpacity={0.2} tiltMaxAngleX={10} tiltMaxAngleY={10} className="mx-auto">
          <div className="avatar-ring w-60 h-60 sm:w-72 sm:h-72 lg:w-96 lg:h-96 rounded-3xl hero-gradient p-1">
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

      <ResumeDownloadModal
        open={confirmResume}
        onClose={() => setConfirmResume(false)}
        resumeUrl={resumeUrl}
        resumeTitle={resumeTitle}
      />
    </section>
  );
}