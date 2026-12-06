import { useState, useEffect } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X, LogIn } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ThemeToggle from './ThemeToggle';

const links = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About' },
  { to: '/skills', label: 'Skills' },
  { to: '/experience', label: 'Experience' },
  { to: '/education', label: 'Education' },
  { to: '/projects', label: 'Projects' },
  { to: '/achievements', label: 'Achievements' },
  { to: '/contact', label: 'Contact' },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all ${scrolled ? 'glass shadow-lg' : 'bg-transparent'}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
        <Link to="/" className="font-heading font-extrabold text-xl gradient-text-animated shrink-0">Portfolio</Link>

        <div className="hidden lg:flex items-center gap-5 xl:gap-8">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                `group relative text-sm font-medium whitespace-nowrap transition-all duration-300 hover:-translate-y-0.5 ${isActive ? 'text-accent' : 'text-light/80 hover:text-accent'}`
              }
            >
              {l.label}
              <span className="headline-bar absolute -bottom-1.5 left-0 !h-[2px] !w-full origin-left scale-x-0 transition-transform duration-300 group-hover:scale-x-100" />
            </NavLink>
          ))}
          <ThemeToggle />
          <Link
            to="/login"
            className="btn-vivid flex items-center gap-2 pill-btn rounded-full px-5 py-2 bg-gradient-to-r from-primary to-secondary text-white text-sm font-bold shadow-lg hover:scale-105 active:scale-95 transition-transform shrink-0"
          >
            <LogIn size={16} /> Login
          </Link>
        </div>

        <div className="flex lg:hidden items-center gap-3">
          <ThemeToggle compact />
          <button className="text-light p-1" aria-label="Toggle navigation menu" onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="lg:hidden glass overflow-y-auto max-h-[calc(100dvh-4.5rem)]"
          >
            <div className="flex flex-col gap-4 px-5 py-4">
              {links.map((l) => (
                <NavLink key={l.to} to={l.to} onClick={() => setOpen(false)} className="text-light/90 hover:text-accent transition-colors">
                  {l.label}
                </NavLink>
              ))}
              <Link to="/login" onClick={() => setOpen(false)} className="text-accent font-bold">Login</Link>
              <div className="flex items-center justify-between border-t border-white/10 pt-3">
                <span className="text-xs font-mono uppercase tracking-widest text-muted">Theme</span>
                <ThemeToggle align="right" />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
