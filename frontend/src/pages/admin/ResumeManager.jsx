import { useEffect, useState } from "react";
import api, { API_BASE } from "../../api/axios";
import { Plus, Trash2, FileText, Star, Download } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import ResumeDownloadModal from "../../components/ResumeDownloadModal";

export default function ResumeManager() {
  const [resumes, setResumes] = useState([]);
  const [title, setTitle] = useState("");
  const [file, setFile] = useState(null);
  const [pendingDownload, setPendingDownload] = useState(null);
  const { isViewer } = useAuth();

  const load = () =>
    api
      .get("/resumes/")
      .then((r) => setResumes(r.data))
      .catch(() => {});
  useEffect(() => {
    load();
  }, []);

  const upload = async () => {
    if (!title || !file) return;
    const fd = new FormData();
    fd.append("title", title);
    fd.append("file", file);
    await api.post("/resumes/", fd, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    setTitle("");
    setFile(null);
    load();
  };
  const makePrimary = async (id) => {
    await api.patch(`/resumes/${id}/`, { is_primary: true });
    load();
  };
  const remove = async (id) => {
    await api.delete(`/resumes/${id}/`);
    load();
  };
  const fileUrl = (f) => {
    if (!f) return null;
    return f.startsWith("http") ? f : `${API_BASE.replace("/api", "")}${f}`;
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">My Resume</h1>
      <div className="panel-vivid accent-a glass rounded-2xl p-6 flex flex-col md:flex-row gap-3 mb-8">
        {!isViewer && (
        <>
        <input
          placeholder="Resume Title (e.g. Kesh Kumar - 2026)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="flex-1 bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 outline-none"
        />
        <input
          type="file"
          accept=".pdf"
          onChange={(e) => setFile(e.target.files[0])}
          className="text-sm"
        />
        <button
          onClick={upload}
          className="flex items-center gap-2 rounded-full px-5 py-2.5 bg-gradient-to-r from-primary to-secondary text-white font-bold whitespace-nowrap"
        >
          <Plus size={16} /> Upload
        </button>
        </>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {resumes.map((r) => (
          <div
            key={r.id}
            className="panel-vivid accent-b glass rounded-xl p-4 flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <FileText className="text-accent" size={20} />
              <div>
                {r.file ? (
                  <a
                    href={fileUrl(r.file)}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold hover:underline"
                  >
                    {r.title}
                  </a>
                ) : (
                  <span className="font-semibold">{r.title}</span>
                )}
                {r.is_primary && (
                  <span className="ml-2 text-xs text-accent font-mono">
                    Primary
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-3">
              {r.file && (
                <button
                  type="button"
                  onClick={() => setPendingDownload(r)}
                  title="Download Resume PDF"
                  className="icon-action text-light/70 hover:text-accent"
                >
                  <Download size={17} />
                </button>
              )}
              {!isViewer && (
                <>
                  {!r.is_primary && (
                    <button
                      onClick={() => makePrimary(r.id)}
                      title="Set primary"
                      className="text-light/50 hover:text-yellow-400"
                    >
                      <Star size={17} />
                    </button>
                  )}
                  <button
                    onClick={() => remove(r.id)}
                    className="icon-action icon-action-danger text-light/50"
                  >
                    <Trash2 size={17} />
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
        {resumes.length === 0 && (
          <p className="text-muted font-mono text-sm">
            No resumes uploaded yet.
          </p>
        )}
      </div>

      <ResumeDownloadModal
        open={Boolean(pendingDownload)}
        onClose={() => setPendingDownload(null)}
        resumeUrl={fileUrl(pendingDownload?.file)}
        resumeTitle={pendingDownload?.title}
      />
    </div>
  );
}
