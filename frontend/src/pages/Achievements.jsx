import { useEffect, useState } from "react";
import Reveal from "../components/Reveal";
import api, { API_BASE } from "../api/axios";
import { X } from "lucide-react";
import useSiteContent from "../hooks/useSiteContent";
import useScrollToHash from "../hooks/useScrollToHash";
const ACHIEVEMENTS_DEFAULTS = {
  heading: "Achievements & Certificates",
  subheading: "Certifications and milestones along the way.",
  intro: "Coursework and certifications I completed to back up the day-to-day work — plus the milestones that marked real progress. Tap any card to view it full size.",
  closing_heading: "Always Learning",
  closing_text: "Technology moves fast, so I keep a steady habit of learning: new frameworks, better testing, cleaner architecture. Each certificate here is one step in that ongoing process rather than the finish line.",
};

/** Vivid accent classes (index.css) cycled across the certificate grid. */
const ACCENTS = ['accent-a', 'accent-b', 'accent-c', 'accent-d', 'accent-e', 'accent-f'];

export default function Achievements() {
  const [certs, setCerts] = useState([]);
  const [zoomed, setZoomed] = useState(null);
  const content = useSiteContent("achievements", ACHIEVEMENTS_DEFAULTS);
  const highlightId = useScrollToHash(certs);

  useEffect(() => {
    api
      .get("/certificates/")
      .then((r) => setCerts(r.data))
      .catch(() => {});
  }, []);

  const imgUrl = (c) =>
    c.image?.startsWith("http")
      ? c.image
      : `${API_BASE.replace("/api", "")}${c.image}`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-24 md:pt-28 pb-10 sm:pb-12">
      <Reveal>
        <h1 className="text-3xl md:text-4xl font-bold mb-2">
          {content.heading}
        </h1>
        <span className="headline-bar mb-3" />
        <p className="text-muted mb-5">{content.subheading}</p>
        <p className="text-muted max-w-3xl leading-relaxed mb-8">{content.intro}</p>

        {certs.length > 0 && (
          <p className="text-sm font-mono text-accent mb-8">
            {certs.length} certificate{certs.length === 1 ? '' : 's'} · {
              new Set(certs.map((c) => (c.date || '').slice(0, 4))).size
            } year{new Set(certs.map((c) => (c.date || '').slice(0, 4))).size === 1 ? '' : 's'}
          </p>
        )}
      </Reveal>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
        {certs.length === 0 && (
          <p className="text-muted font-mono text-sm">
            No certificates yet — add from Admin Dashboard.
          </p>
        )}
        {certs.map((c, i) => (
          <Reveal key={c.id} delay={i * 0.08}>
            <button
              id={`cert-${c.id}`}
              onClick={() => setZoomed(c)}
              className={`block w-full text-left bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden card-vivid ${ACCENTS[i % ACCENTS.length]} ${highlightId === `cert-${c.id}` ? "ring-2 ring-accent shadow-xl shadow-accent/30" : ""}`}
            >
              <div className="aspect-[16/10] w-full bg-white/5 flex items-center justify-center text-muted font-mono text-xs overflow-hidden border-b border-white/10">
                {c.image ? (
                  <img
                    src={imgUrl(c)}
                    alt={c.title}
                    className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                  />
                ) : (
                  "Certificate"
                )}
              </div>
              <div className="p-4 sm:p-5">
                <p className="font-bold">{c.title}</p>
                {c.description && (
                  <p className="text-accent text-xs font-medium mt-1">{c.description}</p>
                )}
                <p className="text-muted text-sm mt-1">{c.date}</p>
              </div>
            </button>
          </Reveal>
        ))}
      </div>

      {certs.length > 0 && (
        <Reveal>
          <div className="card-vivid accent-c relative overflow-hidden rounded-2xl p-6 sm:p-8 mt-10 bg-white/5 backdrop-blur-xl border">
            <span className="faq-rail bar-vivid accent-d absolute left-0 top-0 bottom-0 w-1" />
            <h2 className="text-xl font-bold mb-2 relative z-10">{content.closing_heading}</h2>
            <p className="text-muted leading-relaxed relative z-10">{content.closing_text}</p>
          </div>
        </Reveal>
      )}

      {zoomed && (
        <div
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 sm:p-6"
          onClick={() => setZoomed(null)}
        >
          <div
            className="glass rounded-2xl max-w-2xl w-full p-5 sm:p-6 relative max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="absolute top-4 right-4 text-light/70 hover:text-white"
              onClick={() => setZoomed(null)}
            >
              <X />
            </button>
            <img
              src={imgUrl(zoomed)}
              alt={zoomed.title}
              className="w-full rounded-xl mb-4"
            />
            <h3 className="text-xl font-bold">{zoomed.title}</h3>
            <p className="text-muted text-sm mb-2">{zoomed.date}</p>
            <p className="text-light/80">{zoomed.description}</p>
          </div>
        </div>
      )}
    </div>
  );
}
