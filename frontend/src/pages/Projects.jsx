import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Reveal from "../components/Reveal";
import api, { API_BASE } from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { Code2, ExternalLink, LayoutGrid, Globe, Smartphone, Terminal } from "lucide-react";
import useScrollToHash from "../hooks/useScrollToHash";
import Pagination from "../components/Pagination";

/** Cards per page — 2 per row × 2 rows. */
const PAGE_SIZE = 4;

const resolveMedia = (url) => {
  if (!url) return null;
  if (url.startsWith("http")) return url;
  return `${API_BASE.replace("/api", "")}${url}`;
};

const getHostLabel = (url) => {
  if (!url) return null;
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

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

  // 4 per page; changing the tab restarts at page 1 so you never land on an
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
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-24 md:pt-28 pb-10 sm:pb-12">
      <Reveal>
        <h1 className="text-3xl md:text-4xl font-bold mb-2">Projects</h1>
        <span className="headline-bar mb-3" />
        <p className="text-muted mb-6">A roadmap of live websites, platforms, and apps I've built.</p>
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
                className={`flex items-center gap-2 rounded-full px-3.5 sm:px-4 py-2 text-xs sm:text-sm border transition-colors ${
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

      {/* Two cards per row — browser-framed homepage preview on top of each card. */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
        {visible.length === 0 && (
          <p className="text-muted font-mono text-sm col-span-full">
            No {typeTab === "all" ? "" : typeTab === "app" ? "app " : "web "}
            projects yet — add from Admin Dashboard.
          </p>
        )}
        {pageItems.map((p, i) => {
          const thumbSrc = resolveMedia(p.thumbnail);
          const hostLabel = getHostLabel(p.live_url);
          const displayNumber = String((safePage - 1) * PAGE_SIZE + i + 1).padStart(2, "0");
          const isBackendScript = /scraping|automation/i.test(p.title);

          return (
            <Reveal key={p.id} delay={i * 0.06}>
              <div
                id={`project-${p.id}`}
                className={`group card-vivid ${ACCENTS[i % ACCENTS.length]} bg-darkCard/60 backdrop-blur-xl border-l-4 rounded-xl overflow-hidden h-full flex flex-col ${highlightId === `project-${p.id}` ? "ring-2 ring-accent shadow-xl shadow-accent/30" : ""}`}
              >
                <div className="border-b border-white/10 bg-black/40">
                  {/* Browser frame bar so every card shares an aligned preview header */}
                  <div className="flex items-center justify-between gap-2 px-3 sm:px-3.5 py-2 bg-white/[0.04] border-b border-white/10">
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-400/80" />
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-300/80" />
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
                    </div>
                    <span className="text-[11px] font-mono text-muted truncate max-w-[140px] sm:max-w-[210px] px-2.5 py-0.5 rounded-md bg-white/5 border border-white/10 min-w-0">
                      {hostLabel || (isBackendScript ? "python-automation.py" : "novovitahealthcare.in (offline)")}
                    </span>
                    {p.live_url ? (
                      <a
                        href={p.live_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-mono text-accent hover:underline shrink-0"
                        title={`Visit ${hostLabel || p.title}`}
                      >
                        Live <ExternalLink size={11} />
                      </a>
                    ) : (
                      <span className="w-8 shrink-0" />
                    )}
                  </div>

                  {thumbSrc ? (
                    <div className="aspect-[16/10] w-full overflow-hidden bg-slate-950/60">
                      <img
                        src={thumbSrc}
                        alt={`${p.title} homepage preview`}
                        loading="lazy"
                        className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    </div>
                  ) : (
                    <div className="aspect-[16/10] w-full flex flex-col items-center justify-center gap-2.5 px-6 text-center bg-gradient-to-br from-slate-900/90 via-darkCard to-slate-950">
                      <div className="w-11 h-11 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-accent">
                        {isBackendScript ? <Terminal size={20} /> : <Globe size={20} />}
                      </div>
                      <p className="text-sm font-semibold text-light/90">{p.title}</p>
                      <p className="text-xs font-mono text-muted max-w-xs">
                        {isBackendScript
                          ? "Backend Python automation & scheduled jobs (no standalone webpage)"
                          : "Client website deployed on cPanel (domain currently offline)"}
                      </p>
                    </div>
                  )}
                </div>

                <div className="p-5 sm:p-6 flex flex-col flex-1">
                  <div className="flex items-start justify-between gap-4 mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-accent text-sm">
                        {displayNumber}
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
                      onClick={() => handleViewCode(p.id)}
                      className="flex items-center gap-2 rounded-full px-3 py-1.5 border border-white/20 backdrop-blur hover:border-accent hover:text-accent transition-colors text-xs whitespace-nowrap shrink-0"
                    >
                      <Code2 size={14} /> Login & View Code
                    </button>
                  </div>

                  <h3 className="text-xl font-bold flex items-center gap-2">
                    {p.live_url ? (
                      <a
                        href={p.live_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 hover:text-accent transition-colors"
                      >
                        {p.title}
                        <ExternalLink size={14} className="text-accent shrink-0" />
                      </a>
                    ) : (
                      p.title
                    )}
                  </h3>
                  <p
                    className={`text-xs font-mono uppercase mt-1 ${statusColor[p.status]}`}
                  >
                    {statusLabel[p.status]}
                  </p>
                  <p className="text-muted mt-2 line-clamp-3">{p.description}</p>
                  {p.tech_stack && (
                    <div className="flex flex-wrap gap-2 mt-auto pt-4">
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
              </div>
            </Reveal>
          );
        })}
      </div>

      <Pagination page={safePage} totalPages={totalPages} onChange={setPage} />
    </div>
  );
}
