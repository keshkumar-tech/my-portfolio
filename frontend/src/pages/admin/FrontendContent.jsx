import { useEffect, useState } from 'react';
import api from '../../api/axios';
import { Save, Check } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const PAGES = [
  {
    key: 'home',
    label: 'Home',
    fields: [
      { key: 'hero_eyebrow', label: 'Hero — small label above the title', type: 'text', placeholder: 'Welcome to my portfolio' },
      { key: 'hero_greeting', label: 'Hero — greeting text', type: 'text', placeholder: "Hi, I'm" },
      { key: 'hero_name', label: 'Hero — your name (gradient text)', type: 'text', placeholder: 'Your Name' },
      { key: 'hero_roles', label: 'Hero — rotating job titles (comma separated)', type: 'text', placeholder: 'Full Stack Developer, React Specialist, Django Developer' },
      { key: 'hero_description', label: 'Hero — description paragraph', type: 'textarea', placeholder: 'I build fast, scalable, and beautiful web applications from front to back — turning ideas into polished digital products.' },
      { key: 'about_heading', label: '"About Me" preview — heading', type: 'text', placeholder: 'About Me' },
      { key: 'about_preview', label: '"About Me" preview — short text', type: 'textarea', placeholder: 'A quick glimpse into who I am and what I do.' },
      { key: 'skills_heading', label: '"Skills" preview — heading', type: 'text', placeholder: 'Skills' },
      { key: 'experience_heading', label: '"Experience" preview — heading', type: 'text', placeholder: 'Experience' },
      { key: 'projects_heading', label: '"Projects" preview — heading', type: 'text', placeholder: 'Projects' },
      { key: 'achievements_heading', label: '"Achievements" preview — heading', type: 'text', placeholder: 'Achievements' },
    ],
  },
  {
    key: 'about',
    label: 'About',
    fields: [
      { key: 'page_heading', label: 'Page heading', type: 'text', placeholder: 'About Me' },
      { key: 'intro_line', label: 'Short tagline under your name (left card)', type: 'text', placeholder: 'I am a Full Stack Developer' },
      { key: 'paragraph_1', label: 'Paragraph 1', type: 'textarea', placeholder: "I'm a passionate Full Stack Developer with hands-on experience building modern, scalable web applications using React, Django, and MySQL. I enjoy turning complex problems into clean, intuitive digital products — from pixel-perfect interfaces to robust backend architecture." },
      { key: 'paragraph_2', label: 'Paragraph 2', type: 'textarea', placeholder: "My approach blends strong engineering fundamentals with an eye for design, ensuring every project I ship is both performant and a pleasure to use. I'm constantly exploring new tools and best practices to stay ahead of the curve in a fast-moving industry." },
      { key: 'paragraph_3', label: 'Paragraph 3', type: 'textarea', placeholder: "Beyond code, I care deeply about collaboration, clear communication, and delivering real value to the people I build for — whether that's a startup founder, a small business, or a large team." },
    ],
  },
  {
    key: 'contact',
    label: 'Contact',
    fields: [
      { key: 'heading', label: 'Page heading', type: 'text', placeholder: 'Get In Touch' },
      { key: 'subheading', label: 'Subheading', type: 'textarea', placeholder: 'Have a project in mind or just want to say hi? Reach out anytime.' },
    ],
  },
  {
    key: 'skills',
    label: 'Skills',
    fields: [
      { key: 'heading', label: 'Page heading', type: 'text', placeholder: 'Technical Skills' },
      { key: 'subheading', label: 'Subheading', type: 'textarea', placeholder: 'Languages, frameworks and tools I work with.' },
    ],
  },
  {
    key: 'experience',
    label: 'Experience',
    fields: [
      { key: 'heading', label: 'Page heading', type: 'text', placeholder: 'Experience' },
      { key: 'subheading', label: 'Subheading', type: 'textarea', placeholder: 'My professional journey so far.' },
    ],
  },
];

export default function FrontendContent() {
  const { isViewer } = useAuth();
  const [activeKey, setActiveKey] = useState('home');
  const [values, setValues] = useState({});
  const [recordIds, setRecordIds] = useState({});
  const [saved, setSaved] = useState(null);
  const [saving, setSaving] = useState(false);

  const activePage = PAGES.find((p) => p.key === activeKey);

    useEffect(() => {
    api.get(`/site-content/?page=${activeKey}`).then((r) => {
      const vals = {};
      const ids = {};
      r.data.forEach((c) => { vals[c.key] = c.value; ids[c.key] = c.id; });
      // For fields never saved yet, pre-fill with the same default text
      // that's currently showing live on the public site (its placeholder),
      // so the box always shows the real current content, not a blank field.
      activePage.fields.forEach((f) => {
        if (!(f.key in vals) || !vals[f.key]) vals[f.key] = f.placeholder || '';
      });
      setValues(vals);
      setRecordIds(ids);
    }).catch(() => {});
    // eslint-disable-next-line
  }, [activeKey]);

  const setField = (key, value) => setValues({ ...values, [key]: value });

  const saveAll = async () => {
    setSaving(true);
    for (const field of activePage.fields) {
      const value = values[field.key] || '';
      const existingId = recordIds[field.key];
      if (existingId) {
        await api.patch(`/site-content/${existingId}/`, { value });
      } else {
        const { data } = await api.post('/site-content/', { page: activeKey, key: field.key, value });
        setRecordIds((prev) => ({ ...prev, [field.key]: data.id }));
      }
    }
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-2">Frontend Content Update</h1>
      <p className="text-muted text-sm mb-6">
        Edit the exact text shown on each public page — no code changes needed. Changes go live the moment you hit Save.
      </p>

      <div className="flex flex-wrap gap-2 mb-6">
        {PAGES.map((p) => (
          <button key={p.key} onClick={() => setActiveKey(p.key)}
            className={`px-4 py-2 rounded-full text-sm font-mono ${activeKey === p.key ? 'bg-gradient-to-r from-primary to-secondary text-white font-bold' : 'glass text-light/70'}`}>
            {p.label}
          </button>
        ))}
      </div>

      <div className="glass rounded-2xl p-8 space-y-5 max-w-3xl">
        {activePage.fields.map((f) => (
          <div key={f.key}>
            <label className="text-sm text-light/80 mb-1.5 block font-medium">{f.label}</label>
            {f.type === 'textarea' ? (
              <textarea rows={4} value={values[f.key] ?? ''} placeholder={f.placeholder}
                onChange={(e) => setField(f.key, e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 outline-none focus:border-accent text-sm" />
            ) : (
              <input value={values[f.key] ?? ''} placeholder={f.placeholder}
                onChange={(e) => setField(f.key, e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 outline-none focus:border-accent text-sm" />
            )}
          </div>
        ))}

        {!isViewer && (
          <button onClick={saveAll} disabled={saving}
            className={`flex items-center gap-2 rounded-full px-6 py-3 font-bold ${saved ? 'bg-green-500/20 text-green-400' : 'bg-gradient-to-r from-primary to-secondary text-white'}`}>
            {saved ? <Check size={16} /> : <Save size={16} />}
            {saving ? 'Saving...' : saved ? 'Saved & Published' : 'Save & Publish'}
          </button>
        )}
      </div>
    </div>
  );
}