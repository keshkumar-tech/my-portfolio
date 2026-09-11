import { useEffect, useState } from 'react';
import Reveal from '../components/Reveal';
import api from '../api/axios';
import useSiteContent from '../hooks/useSiteContent';
const SKILLS_DEFAULTS = { heading: 'Technical Skills', subheading: 'Languages, frameworks and tools I work with.' };

const categories = {
  language: 'Programming Languages', frontend: 'Frontend', backend: 'Backend',
  database: 'Databases', tool: 'Tools & Platforms', other: 'Other',
};

export default function Skills() {
  const [skills, setSkills] = useState([]);
  const content = useSiteContent('skills', SKILLS_DEFAULTS);
  useEffect(() => { api.get('/skills/').then((r) => setSkills(r.data)).catch(() => {}); }, []);

  const grouped = skills.reduce((acc, s) => {
    (acc[s.category] = acc[s.category] || []).push(s);
    return acc;
  }, {});

  return (
    <div className="max-w-7xl mx-auto px-6 pt-32 pb-20">
      <Reveal>
        <h1 className="text-3xl md:text-4xl font-bold mb-2">{content.heading}</h1>
       <p className="text-muted mb-10">{content.subheading}</p>
      </Reveal>

      {Object.keys(grouped).length === 0 && (
        <p className="text-muted font-mono text-sm">No skills added yet — add them from Admin Dashboard.</p>
      )}

      <div className="space-y-12">
        {Object.entries(grouped).map(([cat, items]) => (
          <Reveal key={cat}>
            <h2 className="text-xl font-bold mb-4 text-accent">{categories[cat] || cat}</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {items.map((s) => (
                <div key={s.id} className="relative bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-5 hover:-translate-y-2 hover:border-accent transition-all overflow-hidden">
                  <div className="absolute -top-6 -right-6 w-20 h-20 bg-primary/20 rounded-full blur-2xl" />
                  <p className="font-semibold relative z-10">{s.name}</p>
                  <div className="w-full h-1.5 bg-white/10 rounded-full mt-3 overflow-hidden">
                    <div className="h-full hero-gradient" style={{ width: `${s.proficiency}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
