import { useEffect, useState } from "react";
import api, { API_BASE } from "../../api/axios";
import Pagination from "../../components/Pagination";
import { Plus, Trash2, Pencil, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const PAGE_SIZE = 6;

export default function Certificates() {
  const [certs, setCerts] = useState([]);
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null); // null = closed, {} = new, {...} = editing
  const { isViewer } = useAuth();

  const load = () =>
    api
      .get("/certificates/")
      .then((r) => setCerts(r.data))
      .catch(() => {});
  useEffect(() => {
    load();
  }, []);

  const totalPages = Math.max(1, Math.ceil(certs.length / PAGE_SIZE));
  const items = certs.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const save = async (form, id) => {
    const fd = new FormData();
    fd.append("title", form.title);
    fd.append("description", form.description);
    fd.append("date", form.date);
    if (form.image) fd.append("image", form.image);
    if (id)
      await api.patch(`/certificates/${id}/`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
    else
      await api.post("/certificates/", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
    setModal(null);
    load();
  };
  const remove = async (id) => {
    if (!window.confirm("Delete this certificate? This cannot be undone.")) return;
    await api.delete(`/certificates/${id}/`);
    load();
  };
  const imgUrl = (c) =>
    c.image?.startsWith("http")
      ? c.image
      : `${API_BASE.replace("/api", "")}${c.image}`;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Certificates & Achievements</h1>
        {!isViewer && (
          <button
            onClick={() => setModal({})}
            className="flex items-center gap-2 btn-primary-vivid accent-a rounded-full px-4 py-2 text-white text-sm font-bold"
          >
            <Plus size={16} /> Add Certificate
          </button>
        )}
      </div>

      <div className="grid md:grid-cols-3 gap-5">
        {items.map((c) => (
          <div key={c.id} className="panel-vivid accent-a glass rounded-2xl overflow-hidden">
            <div className="h-36 bg-white/5 overflow-hidden">
              {c.image && (
                <img
                  src={imgUrl(c)}
                  alt={c.title}
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <div className="p-5">
              <p className="font-bold">{c.title}</p>
              <p className="text-muted text-sm">{c.date}</p>
              <p className="text-light/70 text-sm mt-2 line-clamp-2">
                {c.description}
              </p>
              {!isViewer && (
                <div className="flex items-center gap-3 mt-3">
                  <button
                    onClick={() => setModal(c)}
                    className="icon-action text-light/50"
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    onClick={() => remove(c.id)}
                    className="icon-action icon-action-danger text-light/50"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
        {items.length === 0 && (
          <p className="text-muted font-mono text-sm col-span-full">
            No certificates yet.
          </p>
        )}
      </div>
      <Pagination page={page} totalPages={totalPages} onChange={setPage} />

      {modal && (
        <CertModal
          cert={modal}
          onClose={() => setModal(null)}
          onSave={save}
          imgUrl={imgUrl}
        />
      )}
    </div>
  );
}

function CertModal({ cert, onClose, onSave, imgUrl }) {
  const [form, setForm] = useState({
    title: cert.title || "",
    description: cert.description || "",
    date: cert.date || "",
    image: null,
  });

  return (
    <div className="scrim-in fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-6">
      <div className="modal-vivid panel-vivid accent-b glass rounded-2xl p-8 max-w-md w-full relative max-h-[90vh] overflow-y-auto">
        <button onClick={onClose} className="absolute top-4 right-4">
          <X />
        </button>
        <h2 className="text-xl font-bold mb-4">
          {cert.id ? "Edit Certificate" : "Add Certificate"}
        </h2>

        {cert.id && cert.image && (
          <img
            src={imgUrl(cert)}
            alt=""
            className="w-full h-32 object-cover rounded-lg mb-4 border border-white/10"
          />
        )}

        <div className="space-y-3">
          <input
            placeholder="Title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 outline-none"
          />
          <textarea
            placeholder="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 outline-none"
          />
          <input
            type="date"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 outline-none"
          />
          <div>
            <label className="text-xs text-muted font-mono mb-1 block">
              {cert.id ? "Replace Image / PDF (optional)" : "Image or PDF"}
            </label>
            <input
              type="file"
              accept="image/*,.pdf"
              onChange={(e) => setForm({ ...form, image: e.target.files[0] })}
              className="input-vivid w-full text-sm"
            />
            <p className="text-[11px] text-muted font-mono mt-1">
              PDF is auto-converted to an image on save.
            </p>
          </div>
          <button
            onClick={() => onSave(form, cert.id)}
            className="btn-primary-vivid accent-a w-full rounded-full py-3 text-white font-bold"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
