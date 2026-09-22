import { useEffect, useState } from "react";
import api from "../../api/axios";
import { Plus, Trash2, Pencil, X, Eye, EyeOff, HelpCircle } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

/**
 * FAQ manager.
 *
 * The home page renders its accordion straight from this list, so whatever is
 * added here appears on the public site immediately (and hidden ones stay in the
 * database without showing). The list doubles as a preview: every question and
 * its answer is readable at a glance, so you can see exactly what visitors see.
 */
export default function FaqAdmin() {
  const [faqs, setFaqs] = useState([]);
  const [modal, setModal] = useState(null); // null closed, {} new, {...} editing
  const [expanded, setExpanded] = useState(null); // id whose answer is shown inline
  const { isViewer } = useAuth();

  const load = () =>
    api
      .get("/faqs/?all=1")
      .then((r) => setFaqs(r.data))
      .catch(() => {});
  useEffect(() => {
    load();
  }, []);

  const save = async (form, id) => {
    if (id) await api.patch(`/faqs/${id}/`, form);
    else await api.post("/faqs/", form);
    setModal(null);
    load();
  };

  const remove = async (id) => {
    if (confirm("Delete this FAQ? It will disappear from the home page.")) {
      await api.delete(`/faqs/${id}/`);
      load();
    }
  };

  /** Show/hide without deleting — the row stays here for later. */
  const toggleActive = async (f) => {
    await api.patch(`/faqs/${f.id}/`, { is_active: !f.is_active });
    load();
  };

  const visibleCount = faqs.filter((f) => f.is_active).length;

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <h1 className="text-2xl font-bold">FAQs</h1>
        {!isViewer && (
          <button
            onClick={() => setModal({})}
            className="flex items-center gap-2 btn-primary-vivid accent-a rounded-full px-4 py-2 text-white text-sm font-bold"
          >
            <Plus size={16} /> Add FAQ
          </button>
        )}
      </div>
      <p className="text-muted text-sm mb-6">
        These questions appear in the animated accordion on the home page.{" "}
        <span className="font-mono text-accent">
          {visibleCount} of {faqs.length}
        </span>{" "}
        are currently visible to visitors.
      </p>

      {faqs.length === 0 && (
        <p className="text-muted font-mono text-sm">
          No FAQs yet — add your first question above.
        </p>
      )}

      <div className="space-y-3">
        {faqs.map((f, i) => {
          const open = expanded === f.id;
          return (
            <div
              key={f.id}
              className={`panel-vivid accent-a glass rounded-xl p-4 ${
                f.is_active ? "" : "opacity-60"
              }`}
            >
              <div className="flex items-start gap-3">
                <span className="flex items-center gap-2 shrink-0">
                  <HelpCircle size={16} className="text-accent" />
                  <span className="font-mono text-xs text-muted">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </span>

                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => setExpanded(open ? null : f.id)}
                    className="text-left w-full"
                  >
                    <p className="font-semibold">{f.question}</p>
                  </button>

                  {/* Answer preview — always readable, collapsed to 2 lines. */}
                  <p
                    className={`text-muted text-sm mt-1.5 whitespace-pre-line ${
                      open ? "" : "line-clamp-2"
                    }`}
                  >
                    {f.answer}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full border-white/15 text-muted">
                      order {f.order}
                    </span>
                    <span
                      className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-full border ${
                        f.is_active
                          ? "border-green-400/40 text-green-400"
                          : "border-amber-400/40 text-amber-400"
                      }`}
                    >
                      {f.is_active ? "visible" : "hidden"}
                    </span>
                    {f.answer.length > 120 && (
                      <button
                        type="button"
                        onClick={() => setExpanded(open ? null : f.id)}
                        className="text-[11px] font-mono text-accent hover:underline"
                      >
                        {open ? "show less" : "read full answer"}
                      </button>
                    )}
                  </div>
                </div>

                {!isViewer && (
                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      onClick={() => toggleActive(f)}
                      title={
                        f.is_active
                          ? "Hide from home page"
                          : "Show on home page"
                      }
                      className="icon-action text-light/50"
                    >
                      {f.is_active ? <Eye size={15} /> : <EyeOff size={15} />}
                    </button>
                    <button
                      onClick={() => setModal(f)}
                      title="Edit"
                      className="icon-action text-light/50"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      onClick={() => remove(f.id)}
                      title="Delete"
                      className="icon-action icon-action-danger text-light/50"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {modal && (
        <FaqModal
          faq={modal}
          nextOrder={faqs.length}
          onClose={() => setModal(null)}
          onSave={save}
        />
      )}
    </div>
  );
}

function FaqModal({ faq, nextOrder, onClose, onSave }) {
  const [form, setForm] = useState({
    question: faq.question || "",
    answer: faq.answer || "",
    order: faq.order ?? nextOrder,
    is_active: faq.is_active ?? true,
  });
  const [error, setError] = useState("");

  const handleSave = () => {
    if (!form.question.trim()) {
      setError("A question is required.");
      return;
    }
    if (!form.answer.trim()) {
      setError("An answer is required.");
      return;
    }
    onSave(form, faq.id);
  };

  return (
    <div className="scrim-in fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-6">
      <div className="modal-vivid panel-vivid accent-b glass rounded-2xl p-8 max-w-lg w-full relative max-h-[90vh] overflow-y-auto">
        <button onClick={onClose} className="absolute top-4 right-4">
          <X />
        </button>
        <h2 className="text-xl font-bold mb-4">
          {faq.id ? "Edit FAQ" : "Add FAQ"}
        </h2>
        <div className="space-y-3">
          <div>
            <label className="text-xs text-muted font-mono mb-1 block">
              Question
            </label>
            <input
              placeholder="e.g. What services do you offer?"
              value={form.question}
              onChange={(e) => setForm({ ...form, question: e.target.value })}
              className="w-full bg-white/5 border-white/10 rounded-lg px-4 py-2.5 outline-none focus:border-accent"
            />
          </div>
          <div>
            <label className="text-xs text-muted font-mono mb-1 block">
              Answer
            </label>
            <textarea
              rows={6}
              placeholder="Write the answer visitors will see when they tap the question."
              value={form.answer}
              onChange={(e) => setForm({ ...form, answer: e.target.value })}
              className="w-full bg-white/5 border-white/10 rounded-lg px-4 py-2.5 outline-none focus:border-accent"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-muted font-mono mb-1 block">
                Display Order
              </label>
              <input
                type="number"
                value={form.order}
                onChange={(e) =>
                  setForm({ ...form, order: Number(e.target.value) })
                }
                className="w-full bg-white/5 border-white/10 rounded-lg px-4 py-2.5 outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="text-xs text-muted font-mono mb-1 block">
                Visibility
              </label>
              <select
                value={form.is_active ? "yes" : "no"}
                onChange={(e) =>
                  setForm({ ...form, is_active: e.target.value === "yes" })
                }
                style={{ colorScheme: "dark" }}
                className="w-full bg-white/5 border-white/10 rounded-lg px-4 py-2.5 outline-none text-light"
              >
                <option value="yes" style={{ backgroundColor: "#161625" }}>
                  Visible on home page
                </option>
                <option value="no" style={{ backgroundColor: "#161625" }}>
                  Hidden
                </option>
              </select>
            </div>
          </div>

          {error && <p className="text-red-400 text-sm">{error}</p>}

          <button
            onClick={handleSave}
            className="btn-primary-vivid accent-a w-full rounded-full py-3 text-white font-bold mt-2"
          >
            Save FAQ
          </button>
        </div>
      </div>
    </div>
  );
}
