import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import Pagination from '../../components/Pagination';
import { Files, FileCode } from 'lucide-react';

const PAGE_SIZE = 6;

export default function AllFiles() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [files, setFiles] = useState([]);
  const [active, setActive] = useState(null);
  const [page, setPage] = useState(1);

  useEffect(() => {
    api.get('/projects/').then((r) => setProjects(r.data)).catch(() => {});
    api.get('/project-files/').then((r) => setFiles(r.data)).catch(() => {});
  }, []);

  const getProjectId = (file) =>
    typeof file.project === 'object' ? file.project?.id : file.project;

  const belongsToProject = (file, projectId) => getProjectId(file) === projectId;
  const countFor = (pid) => files.filter((f) => belongsToProject(f, pid)).length;

  if (active) {
    const projFiles = files.filter((f) => belongsToProject(f, active.id));
    const totalPages = Math.max(1, Math.ceil(projFiles.length / PAGE_SIZE));
    const items = projFiles.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
    return (
      <div>
        <button onClick={() => { setActive(null); setPage(1); }} className="text-accent text-sm font-mono mb-4">← Back to All Files</button>
        <h1 className="text-2xl font-bold mb-6">{active.title} — Files</h1>
        <div className="grid md:grid-cols-2 gap-4">
          {items.map((f) => (
            <button
              key={f.id}
              onClick={() =>
                navigate(`/admin/code-viewer?project=${active.id}&file=${f.id}`)
              }
              title="Open in Code Viewer"
              className="panel-vivid accent-a glass rounded-xl p-4 flex items-center gap-3 text-left hover:-translate-y-0.5 hover:border-accent/40 transition-transform cursor-pointer"
            >
              <FileCode className="text-accent" size={20} />
              <span className="font-mono text-sm truncate">{f.filename}</span>
            </button>
          ))}
          {items.length === 0 && <p className="text-muted font-mono text-sm">No files in this project yet.</p>}
        </div>
        <Pagination page={page} totalPages={totalPages} onChange={setPage} />
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">All Files</h1>
      <div className="grid md:grid-cols-3 gap-5">
        {projects.map((p) => (
          <button key={p.id} onClick={() => setActive(p)} className="panel-vivid accent-b glass rounded-2xl p-6 text-left hover:-translate-y-1 transition-transform">
            <Files className="text-accent mb-3" size={26} />
            <p className="font-bold">{p.title}</p>
            <p className="text-muted text-sm font-mono mt-1">{countFor(p.id)} files</p>
          </button>
        ))}
      </div>
    </div>
  );
}
