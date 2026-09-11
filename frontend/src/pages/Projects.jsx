import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Reveal from "../components/Reveal";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { Code2, ExternalLink } from "lucide-react";
import useScrollToHash from "../hooks/useScrollToHash";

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

export default function Projects() {
  const [projects, setProjects] = useState([]);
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

  return (
    <div className="max-w-5xl mx-auto px-6 pt-32 pb-20">
      <Reveal>
        <h1 className="text-3xl md:text-4xl font-bold mb-2">Projects</h1>
        <p className="text-muted mb-10">A roadmap of things I've built.</p>
      </Reveal>

      <div className="space-y-5">
        {projects.length === 0 && (
          <p className="text-muted font-mono text-sm">
            No projects yet — add from Admin Dashboard.
          </p>
        )}
        {projects.map((p, i) => (
          <Reveal key={p.id} delay={i * 0.06}>
            <div
              id={`project-${p.id}`}
              onClick={() =>
                p.live_url &&
                window.open(p.live_url, "_blank", "noopener,noreferrer")
              }
              className={`bg-darkCard/60 backdrop-blur-xl border-l-4 border-accent rounded-xl p-6 hover:translate-x-1 hover:shadow-lg hover:shadow-accent/20 transition-all ${p.live_url ? "cursor-pointer" : ""} ${highlightId === `project-${p.id}` ? "ring-2 ring-accent shadow-xl shadow-accent/30" : ""}`}
            >
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                  <p className="font-mono text-accent text-sm mb-1">
                    {String(i + 1).padStart(2, "0")}
                  </p>
                  <h3 className="text-xl font-bold flex items-center gap-2">
                    {p.title}
                    {p.live_url && (
                      <ExternalLink size={14} className="text-accent" />
                    )}
                  </h3>
                  <p
                    className={`text-xs font-mono uppercase mt-1 ${statusColor[p.status]}`}
                  >
                    {statusLabel[p.status]}
                  </p>
                  <p className="text-muted mt-2 max-w-2xl">{p.description}</p>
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
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleViewCode(p.id);
                  }}
                  className="flex items-center gap-2 rounded-full px-4 py-2 border border-white/20 backdrop-blur hover:border-accent hover:text-accent transition-colors text-sm whitespace-nowrap"
                >
                  <Code2 size={16} /> Login & View Code
                </button>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
