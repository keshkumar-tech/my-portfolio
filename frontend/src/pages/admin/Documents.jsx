import { useEffect, useRef, useState } from "react";
import api, { API_BASE } from "../../api/axios";
import {
  Plus,
  Trash2,
  FileText,
  Image as ImageIcon,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
  Download,
  Pencil,
  ShieldAlert,
  FolderLock,
  Loader2,
  Check,
  Search,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import PdfCover from "../../components/PdfCover";

const PER_PAGE = 6;

const IMAGE_EXT = [
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
  ".bmp",
  ".svg",
  ".avif",
];

export default function Documents() {
  const { isViewer } = useAuth();

  // ---- Viewers never see the docs (or even the API) — show a themed block ----
  if (isViewer) return <ViewerBlocked />;

  return <AdminDocuments />;
}

/* ------------------------------------------------------------------ *
 * Viewer: a single centered, themed card explaining the restriction * ------------------------------------------------------------------ */
function ViewerBlocked() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4">
      <div className="group relative w-full max-w-lg text-center rounded-3xl glass p-10 shadow-2xl shadow-black/30 transition-all duration-300 hover:-translate-y-1 hover:shadow-black/50">
        {/* soft brand glow that follows the active theme */}
        <span className="pointer-events-none absolute inset-0 rounded-3xl bg-gradient-to-br from-primary/20 via-transparent to-secondary/20 opacity-60 group-hover:opacity-100 transition-opacity" />

        <div className="relative">
          <span className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-secondary text-white shadow-lg">
            <ShieldAlert size={28} />
          </span>

          <h2 className="text-xl font-bold mb-2">Personal Documents</h2>
          <p className="text-muted text-sm leading-relaxed mb-6">
            You are signed in as a{" "}
            <strong className="text-light/90">viewer</strong>, so you do not
            have authority to view my personal documents.
          </p>

          <div className="inline-flex items-center gap-2 rounded-full chip px-4 py-2 text-xs font-mono text-muted">
            <FolderLock size={14} className="text-accent" />
            No authority for this section
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Admin: full upload / view / zoom / update / delete / download
 * ------------------------------------------------------------------ */
function AdminDocuments() {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);

  const [viewing, setViewing] = useState(null);

  // ---- search + pagination ----
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [page, setPage] = useState(1);

  const load = () => {
    setLoading(true);
    api
      .get("/documents/")
      .then((r) => setDocs(r.data))
      .catch((e) =>
        setError(e.response?.data?.detail || "Could not load documents"),
      )
      .finally(() => setLoading(false));
  };
  useEffect(() => {
    load();
  }, []);

  const upload = async () => {
    if (!title.trim() || !file) {
      setError("Please enter a name and choose a PDF or image file.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("title", title.trim());
      fd.append("description", description.trim());
      fd.append("file", file);
      await api.post("/documents/", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setTitle("");
      setDescription("");
      setFile(null);
      const input = document.getElementById("doc-file-input");
      if (input) input.value = "";
      load();
    } catch (e) {
      setError(
        e.response?.data?.file?.[0] ||
          e.response?.data?.detail ||
          "Upload failed. Please try again.",
      );
    }
    setSaving(false);
  };

  const remove = async (doc) => {
    if (!confirm(`Delete "${doc.title}"? This cannot be undone.`)) return;
    await api.delete(`/documents/${doc.id}/`);
    load();
  };

  const fileUrl = (d) =>
    d.file_url ||
    (d.file?.startsWith("http")
      ? d.file
      : `${API_BASE.replace("/api", "")}${d.file}`);

  // Inline URL used inside the <iframe>. The backend serves these with an
  // inline Content-Disposition and a frame-ancestors CSP, which is what lets
  // the browser's PDF viewer render them. Falls back to rewriting the plain
  // media URL if an older API response has no `preview_url`.
  const previewUrl = (d) => {
    if (d.preview_url) return d.preview_url;
    const url = d.file_url || (d.file ? fileUrl(d) : null);
    return url?.replace("/media/", "/media/preview/");
  };

  const isImage = (d) => {
    if (d.file_type) return d.file_type === "image";
    const name = (d.file || "").toLowerCase();
    return IMAGE_EXT.some((ext) => name.endsWith(ext));
  };

  // ---- search / filter / paginate (client-side over the loaded list) ----
  const q = query.trim().toLowerCase();
  const filtered = docs.filter((d) => {
    const matchesType =
      typeFilter === "all" ||
      (typeFilter === "image" && isImage(d)) ||
      (typeFilter === "pdf" && !isImage(d));
    if (!matchesType) return false;
    if (!q) return true;
    return (
      (d.title || "").toLowerCase().includes(q) ||
      (d.description || "").toLowerCase().includes(q)
    );
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  // Keep the page in range when a search shrinks the result set.
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * PER_PAGE;
  const pageItems = filtered.slice(start, start + PER_PAGE);

  return (
    <div>
      <div className="flex items-center gap-3 mb-2">
        <h1 className="text-2xl font-bold">My Documents</h1>
        <span className="text-[11px] font-mono uppercase tracking-widest rounded-full chip px-3 py-1 text-accent">
          Private
        </span>
      </div>
      <p className="text-muted text-sm mb-6">
        Store marksheets, ID cards, passbooks and any other personal documents.
        Images and PDFs are both supported. Only you (super admin) can view,
        edit, download or delete them.
      </p>

      {/* ---------- Upload panel ---------- */}
      <div className="panel-vivid accent-a glass rounded-2xl p-5 mb-8">
        <div className="grid sm:grid-cols-2 gap-3 mb-3">
          <input
            placeholder="Document name (e.g. 10th Marksheet)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="input-vivid surface rounded-lg px-4 py-2.5 outline-none"
          />
          <input
            placeholder="Note (optional) — e.g. Issued 2015, UP Board"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="input-vivid surface rounded-lg px-4 py-2.5 outline-none"
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <label
            htmlFor="doc-file-input"
            className="flex-1 flex items-center gap-3 surface rounded-lg px-4 py-2.5 text-sm text-muted cursor-pointer hover:text-accent transition-colors"
          >
            <Upload size={16} className="text-accent shrink-0" />
            <span className="truncate">
              {file
                ? file.name
                : "Choose a PDF or image… (png, jpg, jpeg, gif, webp, pdf)"}
            </span>
          </label>
          <input
            id="doc-file-input"
            type="file"
            accept=".pdf,image/*"
            className="hidden"
            onChange={(e) => setFile(e.target.files[0] || null)}
          />
          <button
            onClick={upload}
            disabled={saving}
            className="flex items-center justify-center gap-2 rounded-full px-5 py-2.5 bg-gradient-to-r from-primary to-secondary text-white font-bold whitespace-nowrap disabled:opacity-50"
          >
            {saving ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Plus size={16} />
            )}
            {saving ? "Uploading…" : "Upload"}
          </button>
        </div>

        {error && <p className="text-red-400 text-sm mt-3">{error}</p>}
      </div>

      {/* ---------- Search + type filter ---------- */}
      {!loading && docs.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
          <div className="relative flex-1">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none"
            />
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search documents by name or note…"
              className="w-full surface rounded-full pl-9 pr-9 py-2.5 text-sm outline-none focus:border-accent"
            />
            {query && (
              <button
                onClick={() => {
                  setQuery("");
                  setPage(1);
                }}
                title="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-accent"
              >
                <X size={15} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 rounded-full surface p-1 shrink-0">
            {[
              { key: "all", label: "All" },
              { key: "pdf", label: "PDFs" },
              { key: "image", label: "Images" },
            ].map((t) => (
              <button
                key={t.key}
                onClick={() => {
                  setTypeFilter(t.key);
                  setPage(1);
                }}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                  typeFilter === t.key
                    ? "bg-gradient-to-r from-primary to-secondary text-white"
                    : "text-muted hover:text-accent"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <span className="text-[11px] font-mono text-muted shrink-0">
            {filtered.length} of {docs.length}
          </span>
        </div>
      )}

      {/* ---------- Cards ---------- */}
      {loading ? (
        <p className="text-muted font-mono text-sm flex items-center gap-2">
          <Loader2 size={15} className="animate-spin" /> Loading documents…
        </p>
      ) : docs.length === 0 ? (
        <div className="panel-vivid accent-b glass rounded-2xl p-10 text-center">
          <FileText size={30} className="mx-auto mb-3 text-accent/70" />
          <p className="text-muted font-mono text-sm">
            No documents uploaded yet.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="panel-vivid accent-c glass rounded-2xl p-10 text-center">
          <Search size={28} className="mx-auto mb-3 text-accent/70" />
          <p className="text-muted font-mono text-sm">
            No documents match “{query}”.
          </p>
          <button
            onClick={() => {
              setQuery("");
              setTypeFilter("all");
              setPage(1);
            }}
            className="mt-4 rounded-full chip px-4 py-2 text-xs font-semibold text-accent hover:opacity-80"
          >
            Clear search
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {pageItems.map((d) => {
            const img = isImage(d);
            return (
              <div
                key={d.id}
                className="group relative glass rounded-2xl overflow-hidden shadow-lg shadow-black/20 hover:-translate-y-1 hover:shadow-black/40 transition-all duration-300"
              >
                {/* Preview — click opens the zoom viewer */}
                <button
                  onClick={() => setViewing(d)}
                  title="Open"
                  className="relative block w-full h-40 overflow-hidden code-surface"
                >
                  {img ? (
                    <img
                      src={fileUrl(d)}
                      alt={d.title}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    // Real page-1 cover instead of a generic PDF glyph, so the
                    // card shows which document it actually is. Positioned
                    // absolutely so it cannot stretch the card's preview strip.
                    <span className="absolute inset-0 transition-transform duration-500 group-hover:scale-105">
                      <PdfCover url={previewUrl(d)} title={d.title} />
                    </span>
                  )}

                  <span className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center">
                    <span className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1.5 rounded-full bg-white/90 text-[#14141F] text-xs font-bold px-3 py-1.5">
                      <ZoomIn size={13} /> View
                    </span>
                  </span>

                  <span className="absolute top-2 left-2 flex items-center gap-1 rounded-full bg-black/60 text-white text-[10px] font-mono px-2 py-1">
                    {img ? <ImageIcon size={11} /> : <FileText size={11} />}
                    {img ? "IMAGE" : "PDF"}
                  </span>
                </button>

                {/* Meta + actions */}
                <div className="p-4">
                  <p className="font-semibold text-sm truncate" title={d.title}>
                    {d.title}
                  </p>
                  {d.description && (
                    <p className="text-muted text-[11px] font-mono truncate mt-0.5">
                      {d.description}
                    </p>
                  )}

                  <div className="flex items-center gap-2 mt-3">
                    <button
                      onClick={() => setViewing(d)}
                      className="flex-1 flex items-center justify-center gap-1.5 rounded-lg surface px-3 py-2 text-xs font-semibold hover:text-accent transition-colors"
                    >
                      <ZoomIn size={13} /> View
                    </button>
                    <a
                      href={fileUrl(d)}
                      download
                      title="Download"
                      className="flex items-center justify-center rounded-lg surface px-3 py-2 text-muted hover:text-accent transition-colors"
                    >
                      <Download size={13} />
                    </a>
                    <button
                      onClick={() => setViewing(d)}
                      title="Edit name, note or replace the file"
                      className="flex items-center justify-center rounded-lg surface px-3 py-2 text-muted hover:text-accent transition-colors"
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      onClick={() => remove(d)}
                      title="Delete"
                      className="flex items-center justify-center rounded-lg surface px-3 py-2 text-muted hover:text-red-400 transition-colors"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ---------- Pagination ---------- */}
      {!loading && filtered.length > PER_PAGE && (
        <div className="flex flex-wrap items-center justify-center gap-2 mt-6">
          <button
            onClick={() => setPage(Math.max(currentPage - 1, 1))}
            disabled={currentPage === 1}
            className="flex items-center gap-1 rounded-full surface px-4 py-2 text-xs font-semibold text-light/80 hover:text-accent disabled:opacity-40 disabled:hover:text-light/80"
          >
            <ChevronLeft size={14} /> Prev
          </button>

          <div className="flex items-center gap-1">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                onClick={() => setPage(n)}
                aria-current={n === currentPage ? "page" : undefined}
                className={`h-9 w-9 rounded-full text-xs font-bold transition-colors ${
                  n === currentPage
                    ? "bg-gradient-to-r from-primary to-secondary text-white"
                    : "surface text-muted hover:text-accent"
                }`}
              >
                {n}
              </button>
            ))}
          </div>

          <button
            onClick={() => setPage(Math.min(currentPage + 1, totalPages))}
            disabled={currentPage === totalPages}
            className="flex items-center gap-1 rounded-full surface px-4 py-2 text-xs font-semibold text-light/80 hover:text-accent disabled:opacity-40 disabled:hover:text-light/80"
          >
            Next <ChevronRight size={14} />
          </button>

          <span className="basis-full sm:basis-auto text-center text-[11px] font-mono text-muted sm:ml-2">
            Page {currentPage} of {totalPages} · showing {start + 1}–
            {Math.min(start + PER_PAGE, filtered.length)} of {filtered.length}
          </span>
        </div>
      )}

      {viewing && (
        <DocumentViewer
          doc={viewing}
          src={fileUrl(viewing)}
          previewSrc={previewUrl(viewing)}
          isImage={isImage(viewing)}
          onClose={() => setViewing(null)}
          onSaved={() => {
            setViewing(null);
            load();
          }}
        />
      )}
    </div>
  );
}
/* ------------------------------------------------------------------ *
 * DocumentViewer — full-screen lightbox with zoom for images, an
 * inline <iframe> preview for PDFs, plus rename / download / delete.
 * Only reachable by the super admin (viewers never load this page).
 * ------------------------------------------------------------------ */
function DocumentViewer({ doc, src, previewSrc, isImage, onClose, onSaved }) {
  const [zoom, setZoom] = useState(1);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(doc.title);
  const [description, setDescription] = useState(doc.description || "");
  const [newFile, setNewFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const wrapRef = useRef(null);

  // Preview of a freshly chosen replacement file (so the stage can show it
  // immediately, before the save round-trips).
  const [previewUrl, setPreviewUrl] = useState(null);
  const [previewIsImage, setPreviewIsImage] = useState(isImage);

  const shown = previewUrl || src;
  const shownIsImage = previewUrl ? previewIsImage : isImage;

  // PDFs must be framed from the inline preview endpoint; the plain media URL
  // is blocked by X-Frame-Options and would render blank. A locally chosen
  // replacement file previews from its blob URL instead.
  const frameSrc = previewUrl ? shown : previewSrc || src;

  const pickReplacement = (f) => {
    if (!f) return;
    setNewFile(f);
    const lower = f.name.toLowerCase();
    const isImg =
      f.type.startsWith("image/") ||
      /\.(png|jpe?g|gif|webp|bmp|svg|avif)$/.test(lower);
    setPreviewIsImage(isImg);
    setPreviewUrl((old) => {
      if (old) URL.revokeObjectURL(old);
      return URL.createObjectURL(f);
    });
  };

  // Release the object URL when the viewer unmounts
  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl],
  );

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (!isImage) return;
      if (e.key === "+" || e.key === "=") setZoom((z) => Math.min(z + 0.25, 5));
      if (e.key === "-") setZoom((z) => Math.max(z - 0.25, 0.25));
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isImage, onClose]);

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      if (newFile) {
        // A replacement file was chosen — send the whole thing as multipart
        // so title, note and the new image/PDF all land in one request.
        const fd = new FormData();
        fd.append("title", title);
        fd.append("description", description);
        fd.append("file", newFile);
        await api.patch(`/documents/${doc.id}/`, fd, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      } else {
        await api.patch(`/documents/${doc.id}/`, { title, description });
      }
      setSaved(true);
      setTimeout(() => onSaved(), 600);
    } catch (e) {
      setError(
        e.response?.data?.file?.[0] ||
          e.response?.data?.detail ||
          "Could not save changes.",
      );
    }
    setSaving(false);
  };

  const remove = async () => {
    if (!confirm(`Delete "${doc.title}"? This cannot be undone.`)) return;
    await api.delete(`/documents/${doc.id}/`);
    onSaved();
  };

  // Ctrl/⌘ + wheel to zoom the image
  const onWheel = (e) => {
    if (!isImage) return;
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    setZoom((z) =>
      Math.min(Math.max(z + (e.deltaY < 0 ? 0.15 : -0.15), 0.25), 5),
    );
  };

  return (
    <div className="fixed inset-0 z-100 bg-black/80 backdrop-blur-sm flex flex-col">
      {/* Top bar */}
      <div className="flex items-center gap-3 px-4 py-3 code-panel border-b shrink-0">
        <div className="min-w-0 flex-1">
          {editing ? (
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full max-w-md surface rounded-lg px-3 py-2 text-sm outline-none focus:border-accent"
              placeholder="Document name"
            />
          ) : (
            <p className="font-semibold truncate">{doc.title}</p>
          )}
          <p className="text-muted text-[11px] font-mono truncate">
            {isImage ? "Image" : "PDF"} · {doc.description || "no note"}
          </p>
        </div>

        {isImage && (
          <div className="hidden sm:flex items-center gap-1 rounded-full surface px-1 py-1">
            <button
              onClick={() => setZoom((z) => Math.max(z - 0.25, 0.25))}
              className="rounded-full p-1.5 text-light/70 hover:text-accent"
              title="Zoom out"
            >
              <ZoomOut size={15} />
            </button>
            <span className="text-[11px] font-mono w-10 text-center text-muted">
              {Math.round(zoom * 100)}%
            </span>
            <button
              onClick={() => setZoom((z) => Math.min(z + 0.25, 5))}
              className="rounded-full p-1.5 text-light/70 hover:text-accent"
              title="Zoom in"
            >
              <ZoomIn size={15} />
            </button>
            <button
              onClick={() => setZoom(1)}
              className="rounded-full px-2 py-1 text-[11px] font-mono text-light/70 hover:text-accent"
              title="Reset zoom"
            >
              1:1
            </button>
          </div>
        )}

        {editing ? (
          <button
            onClick={save}
            disabled={saving}
            className="flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold bg-gradient-to-r from-primary to-secondary text-white disabled:opacity-50"
          >
            {saved ? <Check size={14} /> : <Pencil size={14} />}
            {saving ? "Saving…" : saved ? "Saved" : "Save"}
          </button>
        ) : (
          <button
            onClick={() => setEditing(true)}
            className="flex items-center gap-1.5 rounded-full surface px-4 py-2 text-sm font-semibold text-light/80 hover:text-accent"
          >
            <Pencil size={14} />{" "}
            <span className="hidden sm:inline">Edit file</span>
            <span className="sm:hidden">Edit</span>
          </button>
        )}

        <a
          href={src}
          download
          className="flex items-center gap-1.5 rounded-full surface px-4 py-2 text-sm font-semibold text-light/80 hover:text-accent"
          title="Download"
        >
          <Download size={14} />{" "}
          <span className="hidden sm:inline">Download</span>
        </a>

        <button
          onClick={remove}
          className="flex items-center gap-1.5 rounded-full surface px-4 py-2 text-sm font-semibold text-light/80 hover:text-red-400"
          title="Delete"
        >
          <Trash2 size={14} /> <span className="hidden sm:inline">Delete</span>
        </button>

        <button
          onClick={onClose}
          className="rounded-full surface p-2 text-light/80 hover:text-accent"
          title="Close (Esc)"
          aria-label="Close viewer"
        >
          <X size={17} />
        </button>
      </div>

      {editing && (
        <div className="px-4 py-3 code-panel border-b shrink-0 space-y-3">
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Note (optional)"
            className="w-full surface rounded-lg px-3 py-2 text-sm outline-none focus:border-accent"
          />

          {/* Replace the underlying image / PDF without creating a new document */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <label
              htmlFor="doc-replace-input"
              className="flex-1 flex items-center gap-3 surface rounded-lg px-3 py-2 text-sm text-muted cursor-pointer hover:text-accent transition-colors min-w-0"
            >
              <Upload size={15} className="text-accent shrink-0" />
              <span className="truncate">
                {newFile
                  ? `Replace with: ${newFile.name}`
                  : "Replace file (optional) — choose a new PDF or image"}
              </span>
            </label>
            <input
              id="doc-replace-input"
              type="file"
              accept=".pdf,image/*"
              className="hidden"
              onChange={(e) => pickReplacement(e.target.files[0] || null)}
            />
            {newFile && (
              <button
                type="button"
                onClick={() => {
                  if (previewUrl) URL.revokeObjectURL(previewUrl);
                  setPreviewUrl(null);
                  setNewFile(null);
                  const el = document.getElementById("doc-replace-input");
                  if (el) el.value = "";
                }}
                className="flex items-center justify-center gap-1.5 rounded-lg surface px-3 py-2 text-xs font-semibold text-muted hover:text-red-400 shrink-0"
                title="Discard the chosen replacement"
              >
                <X size={13} /> Undo
              </button>
            )}
          </div>

          {newFile && (
            <p className="text-[11px] font-mono text-accent">
              Preview below shows the new file — press Save to apply the
              replacement.
            </p>
          )}

          {error && <p className="text-red-400 text-xs">{error}</p>}
        </div>
      )}

      {/* Stage. Images are centered so zoom-out keeps them in view; a PDF
          fills the whole area instead (centering would collapse its height
          and clip every page after the first). */}
      <div
        ref={wrapRef}
        onWheel={onWheel}
        className={`flex-1 min-h-0 p-4 ${
          shownIsImage
            ? "overflow-auto flex items-center justify-center"
            : "flex"
        }`}
      >
        {shownIsImage ? (
          <img
            src={shown}
            alt={doc.title}
            style={{ transform: `scale(${zoom})`, transformOrigin: "center" }}
            className="max-h-full max-w-full object-contain rounded-lg shadow-2xl transition-transform duration-150"
          />
        ) : (
          <iframe
            src={frameSrc}
            title={doc.title}
            className="w-full h-full min-h-[70vh] rounded-lg bg-white shadow-2xl"
          />
        )}
      </div>

      {shownIsImage && (
        <p className="text-center text-[11px] font-mono text-light/50 pb-3 shrink-0">
          Scroll + Ctrl to zoom · Esc to close
        </p>
      )}
    </div>
  );
}
