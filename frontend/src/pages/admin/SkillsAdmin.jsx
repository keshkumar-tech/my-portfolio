import { useEffect, useState } from "react";
import api from "../../api/axios";
import { Plus, Trash2, Pencil, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const CATEGORIES = [
  { value: "language", label: "Programming Language" },
  { value: "frontend", label: "Frontend" },
  { value: "backend", label: "Backend" },
  { value: "database", label: "Database" },
  { value: "tool", label: "Tool / Platform" },
  { value: "other", label: "Other" },
];
const categoryLabel = (v) => CATEGORIES.find((c) => c.value === v)?.label || v;

export default function SkillsAdmin() {
  const [skills, setSkills] = useState([]);
  const [modal, setModal] = useState(null); // null closed, {} new, {...} editing
  const { isViewer } = useAuth();

  const load = () =>
    api
      .get("/skills/")
      .then((r) => setSkills(r.data))
      .catch(() => {});
  useEffect(() => {
    load();
  }, []);

  const grouped = skills.reduce((acc, s) => {
    (acc[s.category] = acc[s.category] || []).push(s);
    return acc;
  }, {});

  const save = async (form, id) => {
    if (id) await api.patch(`/skills/${id}/`, form);
    else await api.post("/skills/", form);
    setModal(null);
    load();
  };
  const remove = async (id) => {
    if (confirm("Delete this skill?")) {
      await api.delete(`/skills/${id}/`);
      load();
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Skills</h1>
        {!isViewer && (
          <button
            onClick={() => setModal({})}
            className="flex items-center gap-2 btn-primary-vivid accent-a rounded-full px-4 py-2 text-white text-sm font-bold"
          >
            <Plus size={16} /> Add Skill
          </button>
        )}
      </div>

      {skills.length === 0 && (
        <p className="text-muted font-mono text-sm">
          No skills yet — add your first one above.
        </p>
      )}

      <div className="space-y-8">
        {Object.entries(grouped).map(([cat, items]) => (
          <div key={cat}>
            <h2 className="text-sm font-mono uppercase tracking-widest text-accent mb-3">
              {categoryLabel(cat)}
            </h2>
            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
              {items.map((s) => (
                <div
                  key={s.id}
                  className="panel-vivid accent-a glass rounded-xl p-4 flex items-center justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between mb-1.5">
                      <p className="font-semibold truncate">{s.name}</p>
                      <span className="text-xs font-mono text-accent shrink-0 ml-2">
                        {s.proficiency}%
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                      <div
                        className="h-full hero-gradient"
                        style={{ width: `${s.proficiency}%` }}
                      />
                    </div>
                  </div>
                  {!isViewer && (
                    <div className="flex items-center gap-3 shrink-0 ml-3">
                      <button
                        onClick={() => setModal(s)}
                        className="icon-action text-light/50"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        onClick={() => remove(s.id)}
                        className="icon-action icon-action-danger text-light/50"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {modal && (
        <SkillModal
          skill={modal}
          onClose={() => setModal(null)}
          onSave={save}
        />
      )}
    </div>
  );
}

function SkillModal({ skill, onClose, onSave }) {
  const [form, setForm] = useState({
    name: skill.name || "",
    category: skill.category || "other",
    proficiency: skill.proficiency ?? 80,
    order: skill.order ?? 0,
  });

  return (
    <div className="scrim-in fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-6">
      <div className="modal-vivid panel-vivid accent-b glass rounded-2xl p-8 max-w-md w-full relative">
        <button onClick={onClose} className="absolute top-4 right-4">
          <X />
        </button>
        <h2 className="text-xl font-bold mb-4">
          {skill.id ? "Edit Skill" : "Add Skill"}
        </h2>
        <div className="space-y-3">
          <div>
            <label className="text-xs text-muted font-mono mb-1 block">
              Skill Name
            </label>
            <input
              placeholder="e.g. React.js"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 outline-none focus:border-accent"
            />
          </div>
          <div>
            <label className="text-xs text-muted font-mono mb-1 block">
              Category
            </label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              style={{ colorScheme: "dark" }}
              className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 outline-none text-light"
            >
              {CATEGORIES.map((c) => (
                <option
                  key={c.value}
                  value={c.value}
                  style={{ backgroundColor: "#161625", color: "#F5F5F7" }}
                >
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-muted font-mono mb-1 block">
              Proficiency: {form.proficiency}%
            </label>
            <input
              type="range"
              min="0"
              max="100"
              value={form.proficiency}
              onChange={(e) =>
                setForm({ ...form, proficiency: Number(e.target.value) })
              }
              className="w-full accent-accent"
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
              className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 outline-none focus:border-accent"
            />
          </div>
          <button
            onClick={() => onSave(form, skill.id)}
            className="btn-primary-vivid accent-a w-full rounded-full py-3 text-white font-bold mt-2"
          >
            Save Skill
          </button>
        </div>
      </div>
    </div>
  );
}
