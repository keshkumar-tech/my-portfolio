import { useEffect, useState } from "react";
import Reveal from "../components/Reveal";
import api, { API_BASE } from "../api/axios";
import { X } from "lucide-react";
import useSiteContent from "../hooks/useSiteContent";
import useScrollToHash from "../hooks/useScrollToHash";
const ACHIEVEMENTS_DEFAULTS = {
  heading: "Achievements & Certificates",
  subheading: "Certifications and milestones along the way.",
};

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
    <div className="max-w-7xl mx-auto px-6 pt-32 pb-20">
      <Reveal>
        <h1 className="text-3xl md:text-4xl font-bold mb-2">
          {content.heading}
        </h1>
        <p className="text-muted mb-10">{content.subheading}</p>
      </Reveal>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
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
              className={`block w-full text-left bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden hover:-translate-y-2 hover:border-accent transition-all ${highlightId === `cert-${c.id}` ? "ring-2 ring-accent shadow-xl shadow-accent/30" : ""}`}
            >
              <div className="h-40 bg-white/5 flex items-center justify-center text-muted font-mono text-xs overflow-hidden">
                {c.image ? (
                  <img
                    src={imgUrl(c)}
                    alt={c.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  "Certificate"
                )}
              </div>
              <div className="p-4">
                <p className="font-bold">{c.title}</p>
                <p className="text-muted text-sm">{c.date}</p>
              </div>
            </button>
          </Reveal>
        ))}
      </div>

      {zoomed && (
        <div
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-6"
          onClick={() => setZoomed(null)}
        >
          <div
            className="glass rounded-2xl max-w-2xl w-full p-6 relative"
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
