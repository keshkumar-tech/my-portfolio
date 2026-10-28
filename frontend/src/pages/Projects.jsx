import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Reveal from "../components/Reveal";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { Code2, ExternalLink, LayoutGrid, Globe, Smartphone } from "lucide-react";
import useScrollToHash from "../hooks/useScrollToHash";
import Pagination from "../components/Pagination";

/** Cards per page — 2 per row × 2 rows. */
const PAGE_SIZE = 4;

const statusColor = {
  active: "text-green-400",
  in_progress: "text-yellow-400",
  completed: "text-accent",
};
const statusLabel = {
  active: "Active",
  in_progress: "In Progress",
  completed: "Completed",
};

/** Web / App split — same labels as the admin tabs. */
const TYPE_TABS = [
  { value: "all", label: "All", icon: LayoutGrid },
  { value: "web", label: "Web Projects", icon: Globe },
  { value: "app", label: "App Projects", icon: Smartphone },
];

/** Vivid accent classes (index.css) cycled across the project list. */
const ACCENTS = ['accent-a', 'accent-b', 'accent-c', 'accent-d', 'accent-e', 'accent-f'];

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [typeTab, setTypeTab] = useState("all");
  const [page, setPage] = useState(1);
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const highlightId = useScrollToHash(projects);

  useEffect(() => {
    api
      .get("/projects/")
      .then((r) => setProjects(r.data))
      .catch(() => {});
  }, []);

  const handleViewCode = (id) => {
    if (isAuthenticated) navigate(`/admin/code-viewer?project=${id}`);
    else navigate("/login");
  };

  // `project_type` may be missing on older rows — treat those as web projects.
  const typeOf = (p) => p.project_type || "web";
  const visible =
    typeTab === "all" ? projects : projects.filter((p) => typeOf(p) === typeTab);

  // 6 per page; changing the tab restarts at page 1 so you never land on an
  // empty page after switching to a smaller list.
  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = visible.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  const changeTab = (value) => {
    setTypeTab(value);
    setPage(1);
  };

  const counts = {
    all: projects.length,
    web: projects.filter((p) => typeOf(p) === "web").length,
    app: projects.filter((p) => typeOf(p) === "app").length,
  };

  return (
    <div className="max-w-5xl mx-auto px-6 pt-32 pb-20">
      <Reveal>
        <h1 className="text-3xl md:text-4xl font-bold mb-2">Projects</h1>
        <span className="headline-bar mb-3" />
        <p className="text-muted mb-6">A roadmap of things I've built.</p>
      </Reveal>

      {/* Web / App filter — projects are shown per type, never mixed. */}
      <Reveal>
        <div className="flex flex-wrap gap-2 mb-8">
          {TYPE_TABS.map((t) => {
            const active = typeTab === t.value;
            return (
              <button
                key={t.value}
                onClick={() => changeTab(t.value)}
                className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm border transition-colors ${
                  active
                    ? "bg-gradient-to-r from-primary to-secondary text-white border-transparent font-semibold"
                    : "border-white/15 text-light/70 hover:border-accent hover:text-accent"
                }`}
              >
                <t.icon size={15} />
                {t.label}
                <span
                  className={`text-[11px] font-mono px-2 py-0.5 rounded-full ${
                    active ? "bg-white/20" : "bg-white/5"
                  }`}
                >
                  {counts[t.value]}
                </span>
              </button>
            );
          })}
        </div>
      </Reveal>

      {/* Two cards per row — 3 across made the cards too tall and narrow. */}
      <div className="grid md:grid-cols-2 gap-5">
        {visible.length === 0 && (
          <p className="text-muted font-mono text-sm col-span-full">
            No {typeTab === "all" ? "" : typeTab === "app" ? "app " : "web "}
            projects yet — add from Admin Dashboard.
          </p>
        )}
        {pageItems.map((p, i) => (
          <Reveal key={p.id} delay={i * 0.06}>
            <div
              id={`project-${p.id}`}
              onClick={() =>
                p.live_url &&
                window.open(p.live_url, "_blank", "noopener,noreferrer")
              }
              className={`card-vivid ${ACCENTS[i % ACCENTS.length]} bg-darkCard/60 backdrop-blur-xl border-l-4 rounded-xl p-6 h-full ${p.live_url ? "cursor-pointer" : ""} ${highlightId === `project-${p.id}` ? "ring-2 ring-accent shadow-xl shadow-accent/30" : ""}`}
            >
              {/* Header row: number + type badge on the left, action button on
                  the right. The button used to sit in the same flex row as the
                  whole body, which squeezed the text into half the card and made
                  it very tall - the description now gets the full width. */}
              <div className="flex items-start justify-between gap-4 mb-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-accent text-sm">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-mono uppercase px-2 py-0.5 rounded-full border ${
                      typeOf(p) === "app"
                        ? "border-cyan/40 text-cyan"
                        : "border-accent/40 text-accent"
                    }`}
                  >
                    {typeOf(p) === "app" ? (
                      <Smartphone size={11} />
                    ) : (
                      <Globe size={11} />
                    )}
                    {typeOf(p) === "app" ? "App" : "Web"}
                  </span>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleViewCode(p.id);
                  }}
                  className="flex items-center gap-2 rounded-full px-3 py-1.5 border border-white/20 backdrop-blur hover:border-accent hover:text-accent transition-colors text-xs whitespace-nowrap shrink-0"
                >
                  <Code2 size={14} /> Login & View Code
                </button>
              </div>

              <h3 className="text-xl font-bold flex items-center gap-2">
                {p.title}
                {p.live_url && (
                  <ExternalLink size={14} className="text-accent shrink-0" />
                )}
              </h3>
              <p
                className={`text-xs font-mono uppercase mt-1 ${statusColor[p.status]}`}
              >
                {statusLabel[p.status]}
              </p>
              {/* line-clamp keeps every card the same height - the full text is
                  still there, just trimmed to 3 lines with an ellipsis. */}
              <p className="text-muted mt-2 line-clamp-3">{p.description}</p>
              {p.tech_stack && (
                <div className="flex flex-wrap gap-2 mt-3">
                  {p.tech_stack.split(",").map((t) => (
                    <span
                      key={t}
                      className="text-xs font-mono bg-white/5 border border-white/10 rounded-full px-3 py-1"
                    >
                      {t.trim()}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </Reveal>
        ))}
      </div>

      <Pagination page={safePage} totalPages={totalPages} onChange={setPage} />
    </div>
  );
}
