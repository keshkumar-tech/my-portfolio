import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { API_BASE } from "../../api/axios";
import Pagination from "../../components/Pagination";
import {
  Pencil,
  Archive,
  Code2,
  RefreshCcw,
  Plus,
  X,
  Trash2,
  LayoutGrid,
  Globe,
  Smartphone,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const PAGE_SIZE = 6;
const resolveMedia = (u) => (!u ? null : u.startsWith("http") ? u : `${API_BASE.replace("/api", "")}${u}`);
const statusOptions = [
  { value: "active", label: "Active" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
];
/** Web / App split — the tab row at the top of the admin list. */
const typeOptions = [
  { value: "all", label: "All", icon: LayoutGrid },
  { value: "web", label: "Web Projects", icon: Globe },
  { value: "app", label: "App Projects", icon: Smartphone },
];

export default function ProjectsList({ statusFilter, typeFilter, title }) {
  const [projects, setProjects] = useState([]);
  const [page, setPage] = useState(1);
  // `typeFilter` comes from the route (Web / App tab); when it is absent the
  // user can still switch between Web, App and All right here.
  const [typeTab, setTypeTab] = useState(typeFilter || "all");

  useEffect(() => {
    if (typeFilter) setTypeTab(typeFilter);
  }, [typeFilter]);
  const [editing, setEditing] = useState(null); // project being edited, or {} for new
  const navigate = useNavigate();
  const { isViewer } = useAuth();

  const load = () =>
    api
      .get("/projects/")
      .then((r) => setProjects(r.data))
      .catch(() => {});
  useEffect(() => {
    load();
  }, []);

  const filtered = projects
    .filter((p) => (typeTab === "all" ? true : p.project_type === typeTab))
    .filter((p) => (statusFilter ? p.status === statusFilter : true));
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Counts for the Web / App / All tabs.
  const typeCounts = {
    all: projects.filter((p) => (statusFilter ? p.status === statusFilter : true)).length,
    web: projects.filter((p) => p.project_type === "web" && (statusFilter ? p.status === statusFilter : true)).length,
    app: projects.filter((p) => p.project_type === "app" && (statusFilter ? p.status === statusFilter : true)).length,
  };

  const saveProject = async (data, id) => {
    const form = new FormData();
    Object.entries(data).forEach(([k, v]) => {
      if (v !== undefined && v !== null) form.append(k, v);
    });
    let savedId = id;
    if (id)
      await api.patch(`/projects/${id}/`, form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
    else {
      const { data: created } = await api.post("/projects/", form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      savedId = created.id;
    }
    if (data.zip_file && savedId) {
      try {
        await api.post(`/projects/${savedId}/extract_zip/`);
      } catch (e) {
        /* retry from Code Viewer */
      }
    }
    setEditing(null);
    load();
  };

  const updateStatus = async (p, status) => {
    await api.patch(`/projects/${p.id}/`, { status });
    load();
  };
  const updateType = async (p, project_type) => {
    await api.patch(`/projects/${p.id}/`, { project_type });
    load();
  };
  const deleteProject = async (id) => {
    if (confirm("Delete this project?")) {
      await api.delete(`/projects/${id}/`);
      load();
    }
  };
  const uploadZip = async (id, file) => {
    const form = new FormData();
    form.append("zip_file", file);
    await api.patch(`/projects/${id}/`, form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    try {
      await api.post(`/projects/${id}/extract_zip/`);
    } catch (e) {
      /* extraction can also be retried from Code Viewer */
    }
    load();
  };

  return (
    <div>
            <div className="flex items-center justify-between mb-6">
       <h1 className="text-2xl font-bold">
          {title || "All Projects"}
       </h1>

        {!isViewer && (
          <button
            onClick={() => setEditing({})}
            className="flex items-center gap-2 btn-primary-vivid accent-a rounded-full px-4 py-2 text-white text-sm font-bold hover:scale-105 transition-transform"
          >
            <Plus size={16} /> New Project
          </button>
        )}
      </div>

            {/* Web / App split — filters the list below without leaving the page. */}
            <div className="flex flex-wrap gap-2 mb-6">
              {typeOptions.map((t) => {
                const active = typeTab === t.value;
                return (
                  <button
                    key={t.value}
                    onClick={() => {
                      setTypeTab(t.value);
                      setPage(1);
                    }}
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
                      {typeCounts[t.value]}
                    </span>
                  </button>
                );
              })}
            </div>

      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
        {pageItems.map((p) => {
          const thumbSrc = resolveMedia(p.thumbnail);
          return (
          <div key={p.id} className="panel-vivid accent-a glass rounded-2xl overflow-hidden flex flex-col">
            {thumbSrc && (
              <div className="aspect-[16/10] w-full overflow-hidden border-b border-white/10 bg-slate-950/60">
                <img
                  src={thumbSrc}
                  alt={`${p.title} preview`}
                  loading="lazy"
                  className="w-full h-full object-cover object-top"
                />
              </div>
            )}
            <div className="p-5 flex-1 flex flex-col">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-bold text-lg">{p.title}</h3>

                <div className="flex items-center gap-2 mt-1">
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-mono uppercase px-2 py-0.5 rounded-full border ${
                      p.project_type === "app"
                        ? "border-cyan/40 text-cyan"
                        : "border-accent/40 text-accent"
                    }`}
                  >
                    {p.project_type === "app" ? (
                      <Smartphone size={11} />
                    ) : (
                      <Globe size={11} />
                    )}
                    {p.project_type === "app" ? "App" : "Web"}
                  </span>
                  <span className="text-xs font-mono uppercase text-muted">
                    {p.status.replace("_", " ")}
                  </span>
                </div>
              </div>

              {!isViewer && (
                <div className="flex flex-col gap-1.5 items-end">
                  <select
                    value={p.status}
                    onChange={(e) => updateStatus(p, e.target.value)}
                    title="Status"
                    className="bg-white/5 border-white/10 rounded-lg text-xs px-2 py-1 outline-none"
                  >
                    {statusOptions.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={p.project_type || "web"}
                    onChange={(e) => updateType(p, e.target.value)}
                    title="Project type"
                    className="bg-white/5 border-white/10 rounded-lg text-xs px-2 py-1 outline-none"
                  >
                    <option value="web">Web Project</option>
                    <option value="app">App Project</option>
                  </select>
                </div>
              )}
            </div>
            <p className="text-muted text-sm mt-2 line-clamp-2">
              {p.description}
            </p>

            <div className="flex items-center gap-3 mt-4 text-light/70">
              

              {!isViewer && (
                <>
                <label
                className="cursor-pointer hover:text-accent"
                title="Update ZIP"
              >
                <Archive size={17} />
                <input
                  type="file"
                  accept=".zip"
                  hidden
                  onChange={(e) =>
                    e.target.files[0] && uploadZip(p.id, e.target.files[0])
                  }
                />
              </label>
                  <button
                    title="Open in Code Viewer"
                    onClick={() =>
                      navigate(`/admin/code-viewer?project=${p.id}`)
                    }
                    className="icon-action"
                  >
                    <Code2 size={17} />
                  </button>

                  <button
                    title="Refresh status"
                    onClick={load}
                    className="icon-action"
                  >
                    <RefreshCcw size={17} />
                  </button>

                  <button
                    title="Edit"
                    onClick={() => setEditing(p)}
                    className="icon-action"
                  >
                    <Pencil size={17} />
                  </button>

                  <button
                    title="Delete"
                    onClick={() => deleteProject(p.id)}
                    className="icon-action icon-action-danger ml-auto"
                  >
                    <Trash2 size={17} />
                  </button>
                </>
              )}
            </div>
            </div>
          </div>
          );
        })}
        {pageItems.length === 0 && (
          <p className="text-muted font-mono text-sm col-span-full">
            No projects here yet.
          </p>
        )}
      </div>

      <Pagination page={page} totalPages={totalPages} onChange={setPage} />

      {editing && (
        <ProjectModal
          project={editing}
          onClose={() => setEditing(null)}
          onSave={saveProject}
        />
      )}
    </div>
  );
}

function ProjectModal({ project, onClose, onSave }) {
  const [form, setForm] = useState({
    title: project.title || "",
    description: project.description || "",
    status: project.status || "active",
    project_type: project.project_type || "web",
    tech_stack: project.tech_stack || "",
    live_url: project.live_url || "",
    repo_url: project.repo_url || "",
  });
  const [zipFile, setZipFile] = useState(null);

  const handleSave = () => {
    const payload = zipFile ? { ...form, zip_file: zipFile } : form;
    onSave(payload, project.id);
  };

  return (
    <div className="scrim-in fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-6">
      <div className="modal-vivid panel-vivid accent-b glass rounded-2xl p-8 max-w-lg w-full relative max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-light/70 hover:text-white"
        >
          <X />
        </button>
        <h2 className="text-xl font-bold mb-4">
          {project.id ? "Edit Project" : "New Project"}
        </h2>
        <div className="space-y-3">
          <input
            placeholder="Title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 outline-none focus:border-accent"
          />
          <textarea
            placeholder="Description"
            rows={4}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 outline-none focus:border-accent"
          />
          <input
            placeholder="Tech Stack (comma separated)"
            value={form.tech_stack}
            onChange={(e) => setForm({ ...form, tech_stack: e.target.value })}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 outline-none focus:border-accent"
          />
          <select
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 outline-none"
          >
            {statusOptions.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          {/* Project type drives the Web / App tabs on the site and in admin. */}
          <div>
            <label className="text-xs text-muted font-mono mb-1 block">Project Type</label>
            <select
              value={form.project_type}
              onChange={(e) => setForm({ ...form, project_type: e.target.value })}
              className="w-full bg-white/5 border-white/10 rounded-lg px-4 py-2.5 outline-none"
            >
              <option value="web">Web Project</option>
              <option value="app">App Project</option>
            </select>
          </div>
          <input
            placeholder="Live URL"
            value={form.live_url}
            onChange={(e) => setForm({ ...form, live_url: e.target.value })}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 outline-none focus:border-accent"
          />
          <input
            placeholder="Repo URL"
            value={form.repo_url}
            onChange={(e) => setForm({ ...form, repo_url: e.target.value })}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 outline-none focus:border-accent"
          />
          <div>
            <label className="text-xs text-muted font-mono mb-1 block">
              Project ZIP (optional — auto-extracts into Code Viewer)
            </label>
            <input
              type="file"
              accept=".zip"
              onChange={(e) => setZipFile(e.target.files[0])}
              className="input-vivid w-full text-sm"
            />
          </div>
          <button
            onClick={handleSave}
            className="btn-primary-vivid accent-a w-full rounded-full py-3 text-white font-bold mt-2"
          >
            Save Project
          </button>
        </div>
      </div>
    </div>
  );
}
