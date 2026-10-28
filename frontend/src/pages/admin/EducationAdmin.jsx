import { useEffect, useState } from "react";
import api from "../../api/axios";
import { Plus, Trash2, Pencil, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

/** Human labels for the education level choices (mirror the Django model). */
const LEVELS = [
  { value: "graduation", label: "Graduation / B.Tech" },
  { value: "class12", label: "Class XII (12th)" },
  { value: "class10", label: "Class X (10th)" },
  { value: "diploma", label: "Diploma" },
  { value: "postgraduation", label: "Post Graduation" },
  { value: "other", label: "Other" },
];

export default function EducationAdmin() {
  const [items, setItems] = useState([]);
  const [modal, setModal] = useState(null); // null closed, {} new, {...} editing
  const { isViewer } = useAuth();

  const load = () =>
    api
      .get("/education/")
      .then((r) => setItems(r.data))
      .catch(() => {});
  useEffect(() => {
    load();
  }, []);

  const save = async (form, id) => {
    if (id) await api.patch(`/education/${id}/`, form);
    else await api.post("/education/", form);
    setModal(null);
    load();
  };

  const remove = async (id) => {
    if (confirm("Delete this education entry?")) {
      await api.delete(`/education/${id}/`);
      load();
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Education</h1>
        {!isViewer && (
          <button
            onClick={() => setModal({})}
            className="flex items-center gap-2 btn-primary-vivid accent-a rounded-full px-4 py-2 text-white text-sm font-bold"
          >
            <Plus size={16} /> Add Education
          </button>
        )}
      </div>

      {items.length === 0 && (
        <p className="text-muted font-mono text-sm">
          No education yet — add your 10th, 12th and graduation details above.
        </p>
      )}

      <div className="space-y-4">
        {items.map((e) => (
          <div
            key={e.id}
            className="panel-vivid accent-a glass rounded-xl p-5 flex items-start justify-between gap-4"
          >
            <div className="min-w-0">
              <p className="text-xs font-mono uppercase tracking-widest text-accent mb-1">
                {[e.start_year, e.end_year].filter(Boolean).join(" — ") ||
                  e.level_display}
              </p>
              <h3 className="text-lg font-bold">{e.degree}</h3>
              <p className="text-light/80 font-medium">{e.institute}</p>
              {(e.board || e.location) && (
                <p className="text-muted text-sm mt-0.5">
                  {[e.board, e.location].filter(Boolean).join(" · ")}
                </p>
              )}
              {e.score && (
                <p className="text-light/90 text-sm mt-1 font-semibold">
                  {e.score}
                </p>
              )}
              {e.description && (
                <p className="text-muted text-sm mt-2">{e.description}</p>
              )}
            </div>
            {!isViewer && (
              <div className="flex items-center gap-3 shrink-0">
                <button
                  onClick={() => setModal(e)}
                  className="icon-action text-light/50"
                  title="Edit"
                >
                  <Pencil size={16} />
                </button>
                <button
                  onClick={() => remove(e.id)}
                  className="icon-action icon-action-danger text-light/50"
                  title="Delete"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {modal && (
        <EducationModal
          item={modal}
          onClose={() => setModal(null)}
          onSave={save}
        />
      )}
    </div>
  );
}

function EducationModal({ item, onClose, onSave }) {
  const [form, setForm] = useState({
    level: item.level || "other",
    degree: item.degree || "",
    institute: item.institute || "",
    board: item.board || "",
    location: item.location || "",
    start_year: item.start_year || "",
    end_year: item.end_year || "",
    score: item.score || "",
    description: item.description || "",
    order: item.order ?? 0,
  });

  const handleSave = () => {
    onSave(
      {
        level: form.level,
        degree: form.degree.trim(),
        institute: form.institute.trim(),
        board: form.board.trim(),
        location: form.location.trim(),
        start_year: form.start_year.trim(),
        end_year: form.end_year.trim(),
        score: form.score.trim(),
        description: form.description.trim(),
        order: Number(form.order) || 0,
      },
      item.id,
    );
  };

  const inputClass =
    "w-full input-vivid bg-white/5 border-white/10 rounded-lg px-4 py-2.5 outline-none focus:border-accent";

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
          {item.id ? "Edit Education" : "Add Education"}
        </h2>
        <div className="space-y-3">
          <div>
            <label className="text-xs text-muted font-mono mb-1 block">
              Level
            </label>
            <select
              value={form.level}
              onChange={(e) => setForm({ ...form, level: e.target.value })}
              className={inputClass}
            >
              {LEVELS.map((l) => (
                <option
                  key={l.value}
                  value={l.value}
                  className="bg-dark text-white"
                >
                  {l.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-muted font-mono mb-1 block">
              Degree / Qualification
            </label>
            <input
              placeholder="e.g. B.Tech, Class XII"
              value={form.degree}
              onChange={(e) => setForm({ ...form, degree: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className="text-xs text-muted font-mono mb-1 block">
              Institute / School / University
            </label>
            <input
              placeholder="e.g. Dr. A.P.J. Abdul Kalam Technical University"
              value={form.institute}
              onChange={(e) => setForm({ ...form, institute: e.target.value })}
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-muted font-mono mb-1 block">
                Board (optional)
              </label>
              <input
                placeholder="e.g. CBSE / U.P. Board"
                value={form.board}
                onChange={(e) => setForm({ ...form, board: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="text-xs text-muted font-mono mb-1 block">
                Location (optional)
              </label>
              <input
                placeholder="e.g. Lucknow"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-muted font-mono mb-1 block">
                Start Year
              </label>
              <input
                placeholder="e.g. 2021"
                value={form.start_year}
                onChange={(e) =>
                  setForm({ ...form, start_year: e.target.value })
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className="text-xs text-muted font-mono mb-1 block">
                End Year
              </label>
              <input
                placeholder="e.g. 2025"
                value={form.end_year}
                onChange={(e) => setForm({ ...form, end_year: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
          <div>
            <label className="text-xs text-muted font-mono mb-1 block">
              Score (CGPA / Percentage)
            </label>
            <input
              placeholder="e.g. CGPA: 7.99 or 78.4%"
              value={form.score}
              onChange={(e) => setForm({ ...form, score: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className="text-xs text-muted font-mono mb-1 block">
              Description (optional)
            </label>
            <textarea
              placeholder="Any extra detail about this qualification"
              rows={3}
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className="text-xs text-muted font-mono mb-1 block">
              Display Order (lower shows first)
            </label>
            <input
              type="number"
              value={form.order}
              onChange={(e) =>
                setForm({ ...form, order: Number(e.target.value) })
              }
              className={inputClass}
            />
          </div>
          <button
            onClick={handleSave}
            className="btn-primary-vivid accent-a w-full rounded-full py-3 text-white font-bold mt-2"
          >
            Save Education
          </button>
        </div>
      </div>
    </div>
  );
}
