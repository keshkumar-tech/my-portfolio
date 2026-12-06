import { useEffect, useState } from 'react';
import api from '../../api/axios';
import { Save, Check, HelpCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import FaqAdmin from './FaqAdmin';

const PAGES = [
  {
    key: 'home',
    label: 'Home',
    fields: [
      { key: 'hero_eyebrow', label: 'Hero — small label above the title', type: 'text', placeholder: 'Welcome to my portfolio' },
      { key: 'hero_greeting', label: 'Hero — greeting text', type: 'text', placeholder: "Hi, I'm" },
      { key: 'hero_name', label: 'Hero — your name (gradient text)', type: 'text', placeholder: 'Kesh Kumar' },
      { key: 'hero_roles', label: 'Hero — rotating job titles (comma separated)', type: 'text', placeholder: 'Full Stack Developer, Angular & React Developer, Python (Django) & MySQL, React Native Developer' },
      { key: 'hero_description', label: 'Hero — description paragraph', type: 'textarea', placeholder: 'Full Stack Developer with 2 years of hands-on experience (including a 6-month internship) building and maintaining production web and mobile apps using Angular, React, React Native, TypeScript, Python (Django) and MySQL.' },
      { key: 'about_heading', label: '"About Me" preview — heading', type: 'text', placeholder: 'About Me' },
      { key: 'about_preview', label: '"About Me" preview — short text', type: 'textarea', placeholder: 'Full Stack Developer with 2 years of hands-on experience across web, mobile and Python automation.' },
      { key: 'skills_heading', label: '"Skills" preview — heading', type: 'text', placeholder: 'Skills' },
      { key: 'experience_heading', label: '"Experience" preview — heading', type: 'text', placeholder: 'Experience' },
      { key: 'projects_heading', label: '"Projects" preview — heading', type: 'text', placeholder: 'Projects' },
      { key: 'achievements_heading', label: '"Achievements" preview — heading', type: 'text', placeholder: 'Achievements' },
      { key: 'services_heading', label: '"What I Do" section — heading', type: 'text', placeholder: 'What I Do' },
      { key: 'services_subheading', label: '"What I Do" section — subheading', type: 'textarea', placeholder: 'Core engineering areas across web, mobile, backend, automation and testing.' },
      { key: 'process_heading', label: '"How I Work" section — heading', type: 'text', placeholder: 'How I Work' },
      { key: 'process_subheading', label: '"How I Work" section — subheading', type: 'textarea', placeholder: 'Practical engineering workflow from requirements to tested production releases.' },
      { key: 'faq_heading', label: 'FAQ section — heading', type: 'text', placeholder: 'Frequently Asked Questions' },
      { key: 'faq_subheading', label: 'FAQ section — subheading', type: 'textarea', placeholder: 'Common questions about my experience, tech stack and recent projects.' },
      { key: 'cta_heading', label: 'Closing call-to-action — heading', type: 'text', placeholder: "Let's build something reliable together" },
      { key: 'cta_text', label: 'Closing call-to-action — text', type: 'textarea', placeholder: 'Looking for a Full Stack Developer or want to discuss a project? Feel free to reach out.' },
    ],
  },
  {
    key: 'about',
    label: 'About',
    fields: [
      { key: 'page_heading', label: 'Page heading', type: 'text', placeholder: 'About Me' },
      { key: 'intro_line', label: 'Short tagline under your name (left card)', type: 'text', placeholder: 'Full Stack Developer | Angular, React, Python (Django), MySQL' },
      { key: 'paragraph_1', label: 'Paragraph 1', type: 'textarea', placeholder: "I'm Kesh Kumar, a Full Stack Developer with 2 years of hands-on experience (including a 6-month internship) building and maintaining production web and mobile applications using Angular, React, React Native, TypeScript, Python (Django), PHP and MySQL." },
      { key: 'paragraph_2', label: 'Paragraph 2', type: 'textarea', placeholder: 'At Vartulz Technologies Pvt. Ltd. (Mar 2025 – Present), I work across 5 live client projects and built Python automation for 8 insurer portals.' },
      { key: 'paragraph_3', label: 'Paragraph 3', type: 'textarea', placeholder: 'Previously interned at Urgent IT Solution (Apr 2024 – Oct 2024) building 4 client websites from scratch and handling on-page SEO; B.Tech CSE (AKTU, 2025, CGPA 7.99).' },
      { key: 'availability', label: 'Availability badge (under your card)', type: 'text', placeholder: 'Full Stack Developer · Faridabad, Haryana' },
      { key: 'highlights_heading', label: '"What I Bring" section — heading', type: 'text', placeholder: 'What I Bring to the Table' },
      { key: 'focus_heading', label: '"Currently Focused On" — heading', type: 'text', placeholder: 'Currently Focused On' },
      { key: 'focus_text', label: '"Currently Focused On" — text', type: 'textarea', placeholder: 'Building production features in Angular, React, React Native and Python (Django) with MySQL...' },
    ],
  },
  {
    key: 'contact',
    label: 'Contact',
    fields: [
      { key: 'heading', label: 'Page heading', type: 'text', placeholder: 'Get In Touch' },
      { key: 'subheading', label: 'Subheading', type: 'textarea', placeholder: 'Based in Faridabad, Haryana — open to Full Stack Developer roles and project collaborations.' },
      { key: 'form_note', label: 'Note above the form', type: 'textarea', placeholder: 'Leave your name, WhatsApp number and a short message — I usually reply within a day.' },
      { key: 'success_message', label: 'Success message after sending', type: 'textarea', placeholder: "Thanks! Your message is on its way — I'll get back to you shortly." },
      { key: 'availability', label: 'Availability line (above WhatsApp button)', type: 'text', placeholder: 'Full Stack Developer · Faridabad, Haryana · +91 9569648077' },
    ],
  },
  {
    key: 'skills',
    label: 'Skills',
    fields: [
      { key: 'heading', label: 'Page heading', type: 'text', placeholder: 'Technical Skills' },
      { key: 'subheading', label: 'Subheading', type: 'textarea', placeholder: 'Languages, frameworks, automation, testing and deployment tools I work with.' },
      { key: 'intro', label: 'Intro paragraph', type: 'textarea', placeholder: 'These are the technologies I use across production web and mobile apps, backend APIs, Python automation scripts, QA testing and live deployments.' },
      { key: 'closing_heading', label: 'Closing section — heading', type: 'text', placeholder: 'Beyond the Toolbox' },
      { key: 'closing_text', label: 'Closing section — text', type: 'textarea', placeholder: 'Experienced across the delivery workflow on live projects using Angular, React, React Native, Python (Django), PHP, MySQL, Postman, Playwright and GitLab.' },
    ],
  },
  {
    key: 'experience',
    label: 'Experience',
    fields: [
      { key: 'heading', label: 'Page heading', type: 'text', placeholder: 'Experience' },
      { key: 'subheading', label: 'Subheading', type: 'textarea', placeholder: 'My professional journey so far.' },
      { key: 'intro', label: 'Intro paragraph', type: 'textarea', placeholder: 'From my 6-month internship building client websites from scratch to working across 5 live production projects and insurer automation...' },
      { key: 'closing_heading', label: 'Closing section — heading', type: 'text', placeholder: 'What This Adds Up To' },
      { key: 'closing_text', label: 'Closing section — text', type: 'textarea', placeholder: 'Two years of hands-on experience (including a 6-month internship) delivering 10+ client projects across government, automotive, real estate, healthcare, education and insurance.' },
    ],
  },
  {
    key: 'achievements',
    label: 'Achievements',
    fields: [
      { key: 'heading', label: 'Page heading', type: 'text', placeholder: 'Achievements & Certificates' },
      { key: 'subheading', label: 'Subheading', type: 'textarea', placeholder: 'Certifications and milestones along the way.' },
      { key: 'intro', label: 'Intro paragraph', type: 'textarea', placeholder: 'Coursework and certifications I completed to back up the day-to-day work...' },
      { key: 'closing_heading', label: 'Closing section — heading', type: 'text', placeholder: 'Always Learning' },
      { key: 'closing_text', label: 'Closing section — text', type: 'textarea', placeholder: 'Technology moves fast, so I keep a steady habit of learning...' },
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
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');

  const activePage = PAGES.find((p) => p.key === activeKey);

  useEffect(() => {
    setLoading(true);
    setLoadError('');
    api.get(`/site-content/?page=${activeKey}`).then((r) => {
      const vals = {};
      const ids = {};
      r.data.forEach((c) => { vals[c.key] = c.value; ids[c.key] = c.id; });
      activePage.fields.forEach((f) => {
        if (!(f.key in vals)) vals[f.key] = f.placeholder || '';
      });
      setValues(vals);
      setRecordIds(ids);
    }).catch((err) => {
      setLoadError(err.response?.data?.detail || 'Could not load page content');
    }).finally(() => setLoading(false));
    // eslint-disable-next-line
  }, [activeKey]);

  const setField = (key, value) => setValues({ ...values, [key]: value });

  const saveAll = async () => {
    setSaving(true);
    setSaveError('');
    try {
      for (const field of activePage.fields) {
        const value = values[field.key] ?? '';
        const existingId = recordIds[field.key];
        if (existingId) {
          await api.patch(`/site-content/${existingId}/`, { value });
        } else {
          const { data } = await api.post('/site-content/', { page: activeKey, key: field.key, value });
          setRecordIds((prev) => ({ ...prev, [field.key]: data.id }));
        }
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      setSaveError(err.response?.data?.detail || 'Could not save page content');
    } finally {
      setSaving(false);
    }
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
        {/* FAQs live here as a tab rather than a separate sidebar entry, so all
            "what the public site shows" editing sits in one place. */}
        <button onClick={() => setActiveKey('faqs')}
          className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-mono ${activeKey === 'faqs' ? 'bg-gradient-to-r from-primary to-secondary text-white font-bold' : 'glass text-light/70'}`}>
          <HelpCircle size={15} /> FAQs
        </button>
      </div>

      {activeKey === 'faqs' && <FaqAdmin />}

      {activeKey !== 'faqs' && loadError && <p className="text-red-400 text-sm mb-4">{loadError}</p>}
      {activeKey !== 'faqs' && saveError && <p className="text-red-400 text-sm mb-4">{saveError}</p>}

      {/* `activePage` is undefined on the FAQs tab, so the text editor is only
          rendered for real content pages — otherwise this map would throw. */}
      {activeKey !== 'faqs' && activePage && (
      <div className="panel-vivid accent-a glass rounded-2xl p-8 space-y-5 max-w-3xl">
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
          <button onClick={saveAll} disabled={saving || loading}
            className={`flex items-center gap-2 rounded-full px-6 py-3 font-bold ${saved ? 'bg-green-500/20 text-green-400' : 'bg-gradient-to-r from-primary to-secondary text-white'}`}>
            {saved ? <Check size={16} /> : <Save size={16} />}
            {saving ? 'Saving...' : saved ? 'Saved & Published' : 'Save & Publish'}
          </button>
        )}
      </div>
      )}
    </div>
  );
}