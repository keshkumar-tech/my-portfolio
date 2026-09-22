import { useEffect, useState } from "react";
import api from "../../api/axios";
import { Plus, Trash2, Pencil, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

export default function ExperienceAdmin() {
  const [items, setItems] = useState([]);
  const [modal, setModal] = useState(null); // null closed, {} new, {...} editing
  const { isViewer } = useAuth();

  const load = () =>
    api
      .get("/experience/")
      .then((r) => setItems(r.data))
      .catch(() => {});
  useEffect(() => {
    load();
  }, []);

  const save = async (form, id) => {
    if (id) await api.patch(`/experience/${id}/`, form);
    else await api.post("/experience/", form);
    setModal(null);
    load();
  };

  const remove = async (id) => {
    if (confirm("Delete this experience?")) {
      await api.delete(`/experience/${id}/`);
      load();
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Experience</h1>
        {!isViewer && (
          <button
            onClick={() => setModal({})}
            className="flex items-center gap-2 btn-primary-vivid accent-a rounded-full px-4 py-2 text-white text-sm font-bold"
          >
            <Plus size={16} /> Add Experience
          </button>
        )}
      </div>

      {items.length === 0 && (
        <p className="text-muted font-mono text-sm">
          No experience yet — add your first one above.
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
                {e.start_date} — {e.is_current ? "Present" : (e.end_date || "—")}
              </p>
              <h3 className="text-lg font-bold">{e.role}</h3>
              <p className="text-light/80 font-medium">{e.company}</p>
              <p className="text-muted text-sm mt-2">{e.description}</p>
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
        <ExperienceModal
          item={modal}
          onClose={() => setModal(null)}
          onSave={save}
        />
      )}
    </div>
  );
}

function ExperienceModal({ item, onClose, onSave }) {
  const [form, setForm] = useState({
    company: item.company || "",
    role: item.role || "",
    start_date: item.start_date || "",
    end_date: item.end_date || "",
    is_current: item.is_current || false,
    description: item.description || "",
    order: item.order ?? 0,
  });

  const handleSave = () => {
    const payload = { ...form };
    if (payload.is_current) payload.end_date = null;
    if (!payload.end_date) delete payload.end_date;
    onSave(payload, item.id);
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
          {item.id ? "Edit Experience" : "Add Experience"}
        </h2>
        <div className="space-y-3">
          <div>
            <label className="text-xs text-muted font-mono mb-1 block">
              Role / Job Title
            </label>
            <input
              placeholder="e.g. Full Stack Developer"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className="text-xs text-muted font-mono mb-1 block">
              Company
            </label>
            <input
              placeholder="e.g. Vartulz Technologies"
              value={form.company}
              onChange={(e) => setForm({ ...form, company: e.target.value })}
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-muted font-mono mb-1 block">
                Start Date
              </label>
              <input
                type="date"
                value={form.start_date}
                onChange={(e) =>
                  setForm({ ...form, start_date: e.target.value })
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className="text-xs text-muted font-mono mb-1 block">
                End Date
              </label>
              <input
                type="date"
                value={form.end_date || ""}
                disabled={form.is_current}
                onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                className={`${inputClass} disabled:opacity-40`}
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-light/80">
            <input
              type="checkbox"
              checked={form.is_current}
              onChange={(e) =>
                setForm({ ...form, is_current: e.target.checked })
              }
              className="accent-accent"
            />
            I currently work here
          </label>
          <div>
            <label className="text-xs text-muted font-mono mb-1 block">
              Description
            </label>
            <textarea
              placeholder="What did you do in this role?"
              rows={4}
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
            Save Experience
          </button>
        </div>
      </div>
    </div>
  );
}
