import { useEffect, useState } from "react";
import Reveal from "../components/Reveal";
import api from "../api/axios";
import useSiteContent from "../hooks/useSiteContent";
import useScrollToHash from "../hooks/useScrollToHash";
const EXPERIENCE_DEFAULTS = {
  heading: "Experience",
  subheading: "My professional journey so far.",
  intro: "From my 6-month internship building client websites from scratch to working across 5 live production projects and insurer automation — here is what I worked on in each role.",
  closing_heading: "What This Adds Up To",
  closing_text: "Two years of hands-on experience (including a 6-month internship) delivering 10+ client projects across government, automotive, real estate, healthcare, education and insurance — combining frontend, backend, automation and testing on real production codebases.",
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
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-24 md:pt-28 pb-10 sm:pb-12">
      <Reveal>
        <h1 className="text-3xl md:text-4xl font-bold mb-2">
          {content.heading}
        </h1>
        <span className="headline-bar block mb-4" />
        <p className="text-muted mb-3">{content.subheading}</p>
        <p className="text-muted max-w-3xl leading-relaxed mb-8">{content.intro}</p>

        {/* Summary strip — counts straight from the data. */}
        {roles > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 max-w-2xl">
            {[
              { label: 'Roles held', value: roles },
              { label: 'Currently active', value: currentCount },
              { label: 'Started in', value: firstYear || '—' },
            ].map((s, i) => (
              <div
                key={s.label}
                className={`card-lift ${ACCENTS[i % ACCENTS.length]} glass rounded-xl p-3 sm:p-4 flex flex-col items-center justify-center text-center`}
              >
                <p className="text-xl sm:text-2xl font-extrabold gradient-text-animated">{s.value}</p>
                <p className="text-muted text-[11px] font-mono mt-1 leading-tight">{s.label}</p>
              </div>
            ))}
          </div>
        )}
      </Reveal>

      <div className="space-y-6 mt-8">
        {items.length === 0 && (
          <p className="text-muted font-mono text-sm">
            No experience added yet — add from Admin Dashboard.
          </p>
        )}
        {items.map((e, i) => (
          <Reveal key={e.id} delay={i * 0.08}>
            <div
              id={`exp-${e.id}`}
              className={`card-vivid ${ACCENTS[i % ACCENTS.length]} bg-darkCard/60 backdrop-blur-xl border border-l-4 rounded-xl p-5 sm:p-7 overflow-hidden ${highlightId === `exp-${e.id}` ? "ring-2 ring-accent shadow-xl shadow-accent/30" : ""}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 mb-3">
                <div className="min-w-0">
                  <h3 className="text-xl sm:text-2xl font-bold text-white leading-snug">{e.role}</h3>
                  <p className="text-white/90 font-medium mt-1">{e.company}</p>
                </div>
                <p className="font-mono text-xs uppercase tracking-widest text-white/80 shrink-0 pt-1">
                  {e.start_date} — {e.is_current ? "Present" : e.end_date}
                </p>
              </div>
              {e.description && (
                <p className="text-white/80 leading-relaxed">{e.description}</p>
              )}
            </div>
          </Reveal>
        ))}
      </div>

      {items.length > 0 && (
        <Reveal>
          <div className="card-vivid accent-b relative overflow-hidden rounded-2xl p-6 sm:p-8 mt-9 bg-white/5 backdrop-blur-xl border">
            <span className="faq-rail bar-vivid accent-c absolute left-0 top-0 bottom-0 w-1" />
            <h2 className="text-xl font-bold mb-2 relative z-10">{content.closing_heading}</h2>
            <p className="text-muted leading-relaxed relative z-10">{content.closing_text}</p>
          </div>
        </Reveal>
      )}
    </div>
  );
}
