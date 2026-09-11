import { useEffect, useState } from "react";
import Reveal from "../components/Reveal";
import api from "../api/axios";
import useSiteContent from "../hooks/useSiteContent";
import useScrollToHash from "../hooks/useScrollToHash";
const EXPERIENCE_DEFAULTS = {
  heading: "Experience",
  subheading: "My professional journey so far.",
};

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

  return (
    <div className="max-w-5xl mx-auto px-6 pt-32 pb-20">
      <Reveal>
        <h1 className="text-3xl md:text-4xl font-bold mb-2">
          {content.heading}
        </h1>
        <p className="text-muted mb-10">{content.subheading}</p>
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
              className={`bg-darkCard/60 backdrop-blur-xl border-l-4 border-accent rounded-xl p-6 hover:translate-x-1 hover:shadow-lg hover:shadow-accent/20 transition-all ${highlightId === `exp-${e.id}` ? "ring-2 ring-accent shadow-xl shadow-accent/30" : ""}`}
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
    </div>
  );
}
