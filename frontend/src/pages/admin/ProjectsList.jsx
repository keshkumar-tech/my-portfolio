import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios";
import Pagination from "../../components/Pagination";
import {
  Pencil,
  Archive,
  FolderCog,
  Code2,
  RefreshCcw,
  Plus,
  X,
  Trash2,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const PAGE_SIZE = 6;
const statusOptions = [
  { value: "active", label: "Active" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
];

export default function ProjectsList({ statusFilter, title }) {
  const [projects, setProjects] = useState([]);
  const [page, setPage] = useState(1);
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

  const filtered = statusFilter
    ? projects.filter((p) => p.status === statusFilter)
    : projects;
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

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
      className="flex items-center gap-2 rounded-full px-4 py-2 bg-gradient-to-r from-primary to-secondary text-white text-sm font-bold hover:scale-105 transition-transform"
    >
      <Plus size={16} /> New Project
    </button>
  )}
</div>

      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
        {pageItems.map((p) => (
          <div key={p.id} className="glass rounded-2xl p-5">
            <div className="flex items-start justify-between">
  <div>
    <h3 className="font-bold text-lg">{p.title}</h3>

    {!isViewer && (
      <span className="text-xs font-mono uppercase text-accent">
        {p.status.replace("_", " ")}
      </span>
    )}
  </div>

  {!isViewer && (
    <select
      value={p.status}
      onChange={(e) => updateStatus(p, e.target.value)}
      className="bg-white/5 border border-white/10 rounded-lg text-xs px-2 py-1 outline-none"
    >
      {statusOptions.map((s) => (
        <option key={s.value} value={s.value}>
          {s.label}
        </option>
      ))}
    </select>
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
                  <button title="Folder update" className="hover:text-accent">
                    <FolderCog size={17} />
                  </button>

                  <button
                    title="Open in Code Viewer"
                    onClick={() =>
                      navigate(`/admin/code-viewer?project=${p.id}`)
                    }
                    className="hover:text-accent"
                  >
                    <Code2 size={17} />
                  </button>

                  <button
                    title="Refresh status"
                    onClick={load}
                    className="hover:text-accent"
                  >
                    <RefreshCcw size={17} />
                  </button>

                  <button
                    title="Edit"
                    onClick={() => setEditing(p)}
                    className="hover:text-accent"
                  >
                    <Pencil size={17} />
                  </button>

                  <button
                    title="Delete"
                    onClick={() => deleteProject(p.id)}
                    className="hover:text-red-400 ml-auto"
                  >
                    <Trash2 size={17} />
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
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
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-6">
      <div className="glass rounded-2xl p-8 max-w-lg w-full relative max-h-[90vh] overflow-y-auto">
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
              className="w-full text-sm"
            />
          </div>
          <button
            onClick={handleSave}
            className="w-full rounded-full py-3 bg-gradient-to-r from-primary to-secondary text-white font-bold mt-2"
          >
            Save Project
          </button>
        </div>
      </div>
    </div>
  );
}
