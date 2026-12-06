import { useEffect, useState } from "react";
import Reveal from "../components/Reveal";
import api from "../api/axios";
import useSiteContent from "../hooks/useSiteContent";
import useScrollToHash from "../hooks/useScrollToHash";

const EDUCATION_DEFAULTS = {
  heading: "Education",
  subheading: "My academic background, from school to graduation.",
  intro:
    "The qualifications behind the work — where I studied, what I studied and how I scored. Every detail here is kept up to date from the admin panel.",
  closing_heading: "Learning Never Stops",
  closing_text:
    "Formal education gave me the fundamentals; real projects taught me how to apply them. I keep learning new tools and technologies with every build.",
};

/** Vivid accent classes (index.css) cycled down the timeline. */
const ACCENTS = [
  "accent-a",
  "accent-b",
  "accent-c",
  "accent-d",
  "accent-e",
  "accent-f",
];

/** Turn the two year fields into a single readable period string. */
function periodOf(item) {
  if (item.start_year && item.end_year)
    return `${item.start_year} — ${item.end_year}`;
  return item.start_year || item.end_year || "";
}

export default function Education() {
  const [items, setItems] = useState([]);
  const content = useSiteContent("education", EDUCATION_DEFAULTS);
  const highlightId = useScrollToHash(items);

  useEffect(() => {
    api
      .get("/education/")
      .then((r) => setItems(r.data))
      .catch(() => {});
  }, []);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-24 md:pt-28 pb-10 sm:pb-12">
      <Reveal>
        <h1 className="text-3xl md:text-4xl font-bold mb-2">
          {content.heading}
        </h1>
        <span className="headline-bar mb-3" />
        <p className="text-muted mb-5">{content.subheading}</p>
        <p className="text-muted max-w-3xl leading-relaxed mb-8">
          {content.intro}
        </p>

        {/* Summary strip — counts straight from the data. */}
        {items.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 max-w-2xl">
            {[
              { label: "Qualifications", value: items.length },
              { label: "Highest", value: items[0]?.degree || "—" },
              {
                label: "Since",
                value: items[items.length - 1]?.start_year || "—",
              },
            ].map((s, i) => (
              <div
                key={s.label}
                className={`card-lift ${ACCENTS[i % ACCENTS.length]} glass rounded-xl p-4 text-center min-w-0`}
              >
                <p className="text-xl sm:text-2xl font-extrabold gradient-text-animated truncate">
                  {s.value}
                </p>
                <p className="text-muted text-[11px] font-mono mt-1">
                  {s.label}
                </p>
              </div>
            ))}
          </div>
        )}
      </Reveal>

      <div className="space-y-6 mt-8">
        {items.length === 0 && (
          <p className="text-muted font-mono text-sm">
            No education added yet — add from Admin Dashboard.
          </p>
        )}
        {items.map((e, i) => (
          <Reveal key={e.id} delay={i * 0.08}>
            <div
              id={`edu-${e.id}`}
              className={`card-vivid ${ACCENTS[i % ACCENTS.length]} bg-darkCard/60 backdrop-blur-xl border-l-4 rounded-xl p-5 sm:p-6 ${highlightId === `edu-${e.id}` ? "ring-2 ring-accent shadow-xl shadow-accent/30" : ""}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-xl sm:text-2xl font-bold text-white">{e.degree}</h3>
                  <p className="text-white/90 font-medium">{e.institute}</p>
                  {(e.board || e.location) && (
                    <p className="text-white/70 text-sm mt-1">
                      {[e.board, e.location].filter(Boolean).join(" · ")}
                    </p>
                  )}
                </div>
                {periodOf(e) && (
                  <p className="font-mono text-xs uppercase tracking-widest text-white/80 shrink-0">
                    {periodOf(e)}
                  </p>
                )}
              </div>

              {e.score && (
                <p className="mt-4 inline-flex items-center rounded-full bg-white/10 px-3 py-1 text-sm font-semibold text-white">
                  {e.score}
                </p>
              )}
              {e.description && (
                <p className="text-white/80 mt-3 leading-relaxed">
                  {e.description}
                </p>
              )}
            </div>
          </Reveal>
        ))}
      </div>

      {items.length > 0 && (
        <Reveal>
          <div className="card-vivid accent-b relative overflow-hidden rounded-2xl p-6 sm:p-8 mt-10 bg-white/5 backdrop-blur-xl border">
            <span className="faq-rail bar-vivid accent-c absolute left-0 top-0 bottom-0 w-1" />
            <h2 className="text-xl font-bold mb-2 relative z-10">
              {content.closing_heading}
            </h2>
            <p className="text-muted leading-relaxed relative z-10">
              {content.closing_text}
            </p>
          </div>
        </Reveal>
      )}
    </div>
  );
}
