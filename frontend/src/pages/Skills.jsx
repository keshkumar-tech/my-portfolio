import { useEffect, useState } from 'react';
import Reveal from '../components/Reveal';
import api from '../api/axios';
import useSiteContent from '../hooks/useSiteContent';
const SKILLS_DEFAULTS = {
  heading: 'Technical Skills',
  subheading: 'Languages, frameworks, automation, testing and deployment tools I work with.',
  intro: 'These are the technologies I use across production web and mobile apps, backend APIs, Python automation scripts, QA testing and live deployments.',
  closing_heading: 'Beyond the Toolbox',
  closing_text: 'Experienced across the delivery workflow on live projects: building UIs in Angular, React and React Native, integrating REST APIs with Python (Django), PHP and MySQL, automating portal workflows in Python, testing with Postman and Playwright, and deploying via GitLab, cPanel and Render.',
};

const categories = {
  language: 'Programming Languages', frontend: 'Frontend', backend: 'Backend',
  database: 'Databases', tool: 'Tools & Platforms', other: 'Other',
};

/** Six vivid accent classes (defined in index.css) cycled across the grid so
 *  every card carries its own colour while staying font/size-identical. */
const ACCENTS = ['accent-a', 'accent-b', 'accent-c', 'accent-d', 'accent-e', 'accent-f'];

export default function Skills() {
  const [skills, setSkills] = useState([]);
  const content = useSiteContent('skills', SKILLS_DEFAULTS);
  useEffect(() => { api.get('/skills/').then((r) => setSkills(r.data)).catch(() => {}); }, []);

  // Average proficiency drives the summary strip — a real number, not decoration.
  const avg = skills.length
    ? Math.round(skills.reduce((sum, s) => sum + (s.proficiency || 0), 0) / skills.length)
    : 0;
  const categoryCount = new Set(skills.map((s) => s.category)).size;

  const grouped = skills.reduce((acc, s) => {
    (acc[s.category] = acc[s.category] || []).push(s);
    return acc;
  }, {});

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-24 md:pt-28 pb-10 sm:pb-12">
      <Reveal>
        <h1 className="text-3xl md:text-4xl font-bold mb-2">{content.heading}</h1>
        <span className="headline-bar mb-3" />
        <p className="text-muted mb-5">{content.subheading}</p>
        <p className="text-muted max-w-3xl leading-relaxed mb-8">{content.intro}</p>

        {/* Live summary strip so the top of the page carries real information. */}
        {skills.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 max-w-2xl mb-10">
            {[
              { label: 'Skills listed', value: skills.length },
              { label: 'Categories', value: categoryCount },
              { label: 'Avg. proficiency', value: `${avg}%` },
            ].map((s, i) => (
              <div key={s.label} className={`card-lift ${ACCENTS[i % ACCENTS.length]} glass rounded-xl p-4 text-center`}>
                <p className="text-2xl font-extrabold gradient-text-animated">{s.value}</p>
                <p className="text-muted text-[11px] font-mono mt-1">{s.label}</p>
              </div>
            ))}
          </div>
        )}
      </Reveal>

      {Object.keys(grouped).length === 0 && (
        <p className="text-muted font-mono text-sm">No skills added yet — add them from Admin Dashboard.</p>
      )}

      <div className="space-y-9">
        {Object.entries(grouped).map(([cat, items]) => (
          <Reveal key={cat}>
            <h2 className="text-xl font-bold mb-1 text-accent">{categories[cat] || cat}</h2>
            <span className="headline-bar mb-4" />
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {items.map((s, i) => (
                <div key={s.id} className={`card-vivid ${ACCENTS[i % ACCENTS.length]} relative bg-white/5 backdrop-blur-xl border rounded-2xl p-4 sm:p-5 overflow-hidden min-w-0`}>
                  <div className={`icon-vivid ${ACCENTS[i % ACCENTS.length]} w-10 h-10 mb-3 text-sm font-bold`}>
                    {s.name.slice(0, 1).toUpperCase()}
                  </div>
                  <p className="font-semibold relative z-10 break-words">{s.name}</p>
                  <div className="relative w-full h-1.5 bg-white/10 rounded-full mt-3 overflow-hidden">
                    <div className={`bar-vivid bar-shine h-full rounded-full ${ACCENTS[i % ACCENTS.length]}`} style={{ width: `${s.proficiency}%` }} />
                  </div>
                  <p className="text-xs font-mono text-muted mt-2 relative z-10">{s.proficiency}%</p>
                </div>
              ))}
            </div>
          </Reveal>
        ))}
      </div>

      {/* Closing note — the soft skills that do not fit a percentage bar. */}
      {skills.length > 0 && (
        <Reveal>
          <div className="card-vivid accent-a relative overflow-hidden rounded-2xl p-6 sm:p-8 mt-10 bg-white/5 backdrop-blur-xl border">
            <span className="faq-rail bar-vivid accent-b absolute left-0 top-0 bottom-0 w-1" />
            <h2 className="text-xl font-bold mb-2 relative z-10">{content.closing_heading}</h2>
            <p className="text-muted leading-relaxed relative z-10">{content.closing_text}</p>
          </div>
        </Reveal>
      )}
    </div>
  );
}
