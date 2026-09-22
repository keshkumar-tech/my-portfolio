import { useEffect, useState } from "react";
import Reveal from "../components/Reveal";
import api from "../api/axios";
import useSiteContent from "../hooks/useSiteContent";
import useScrollToHash from "../hooks/useScrollToHash";
const EXPERIENCE_DEFAULTS = {
  heading: "Experience",
  subheading: "My professional journey so far.",
  intro: "Each role below added something to how I build software — from writing my first production components to owning features end to end. Scroll through to see what I actually did, not just where I worked.",
  closing_heading: "What This Adds Up To",
  closing_text: "Four years of shipping real products with real constraints: client deadlines, legacy code, performance budgets and users who need things to just work. That is the experience I bring to your project.",
};

/** Vivid accent classes (index.css) cycled down the timeline. */
const ACCENTS = ['accent-a', 'accent-b', 'accent-c', 'accent-d', 'accent-e', 'accent-f'];

export default function Experience() {
  const [items, setItems] = useState([]);
  const content = useSiteContent("experience", EXPERIENCE_DEFAULTS);
  const highlightId = useScrollToHash(items);
  useEffect(() => {
    api
      .get("/experience/")
      .then((r) => setItems(r.data))
      .catch(() => {});
  }, []);

  const roles = items.length;
  const currentCount = items.filter((e) => e.is_current).length;
  const earliest = items.reduce((min, e) => (!min || e.start_date < min ? e.start_date : min), "");
  const firstYear = earliest ? earliest.slice(0, 4) : "";

  return (
    <div className="max-w-5xl mx-auto px-6 pt-32 pb-20">
      <Reveal>
        <h1 className="text-3xl md:text-4xl font-bold mb-2">
          {content.heading}
        </h1>
        <span className="headline-bar mb-3" />
        <p className="text-muted mb-5">{content.subheading}</p>
        <p className="text-muted max-w-3xl leading-relaxed mb-8">{content.intro}</p>

        {/* Summary strip — counts straight from the data. */}
        {roles > 0 && (
          <div className="grid grid-cols-3 gap-4 max-w-2xl">
            {[
              { label: 'Roles held', value: roles },
              { label: 'Currently active', value: currentCount },
              { label: 'Started in', value: firstYear || '—' },
            ].map((s, i) => (
              <div key={s.label} className={`card-lift ${ACCENTS[i % ACCENTS.length]} glass rounded-xl p-4 text-center`}>
                <p className="text-2xl font-extrabold gradient-text-animated">{s.value}</p>
                <p className="text-muted text-[11px] font-mono mt-1">{s.label}</p>
              </div>
            ))}
          </div>
        )}
      </Reveal>

      <div className="space-y-6">
        {items.length === 0 && (
          <p className="text-muted font-mono text-sm">
            No experience added yet — add from Admin Dashboard.
          </p>
        )}
        {items.map((e, i) => (
          <Reveal key={e.id} delay={i * 0.08}>
            <div
              id={`exp-${e.id}`}
              className={`card-vivid ${ACCENTS[i % ACCENTS.length]} bg-darkCard/60 backdrop-blur-xl border-l-4 rounded-xl p-6 ${highlightId === `exp-${e.id}` ? "ring-2 ring-accent shadow-xl shadow-accent/30" : ""}`}
            >
              <p className="font-mono text-xs uppercase tracking-widest text-white/80 mb-1">
                {e.start_date} — {e.is_current ? "Present" : e.end_date}
              </p>
              <h3 className="text-2xl font-bold text-white">{e.role}</h3>
              <p className="text-white/90 font-medium mb-3">{e.company}</p>
              <p className="text-white/80">{e.description}</p>
            </div>
          </Reveal>
        ))}
      </div>

      {items.length > 0 && (
        <Reveal>
          <div className="card-vivid accent-b relative overflow-hidden rounded-2xl p-8 mt-14 bg-white/5 backdrop-blur-xl border">
            <span className="faq-rail bar-vivid accent-c absolute left-0 top-0 bottom-0 w-1" />
            <h2 className="text-xl font-bold mb-2 relative z-10">{content.closing_heading}</h2>
            <p className="text-muted leading-relaxed relative z-10">{content.closing_text}</p>
          </div>
        </Reveal>
      )}
    </div>
  );
}
