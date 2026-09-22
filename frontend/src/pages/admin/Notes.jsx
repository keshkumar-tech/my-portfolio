import { useEffect, useState, useMemo } from 'react';
import api, { API_BASE } from '../../api/axios';
import Prism from 'prismjs';
import 'prismjs/components/prism-jsx';
import 'prismjs/components/prism-typescript';
import 'prismjs/components/prism-tsx';
import 'prismjs/components/prism-python';
import 'prismjs/components/prism-json';
import 'prismjs/components/prism-css';
import 'prismjs/components/prism-scss';
import 'prismjs/components/prism-markup';
import 'prismjs/components/prism-bash';
import 'prismjs/components/prism-sql';
import 'prismjs/components/prism-php';
import 'prismjs/components/prism-java';
import 'prismjs/components/prism-c';
import 'prismjs/components/prism-cpp';
import 'prismjs/components/prism-yaml';
import 'prismjs/components/prism-markdown';
import 'prismjs/themes/prism-tomorrow.css';
import * as XLSX from 'xlsx';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';
import {
  Folder, FolderOpen, FolderPlus, FileText, FileImage, FileArchive, FileCode,
  FileSpreadsheet, FileJson, Upload, Trash2, Download, RefreshCw, ChevronRight,
  ChevronDown, Save, X, NotebookText, Loader2, ChevronLeft, ZoomIn, ZoomOut, ImageOff,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString();

const IMAGE_EXT = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'ico', 'bmp', 'avif', 'tiff', 'tif', 'apng'];
const CODE_EXT = ['js', 'jsx', 'ts', 'tsx', 'py', 'html', 'css', 'json', 'php', 'java', 'c', 'cpp', 'sql', 'sh', 'yml', 'yaml', 'md'];

const iconFor = (filename, size = 15) => {
  const ext = filename.split('.').pop().toLowerCase();
  if (IMAGE_EXT.includes(ext)) return <FileImage size={size} className="text-pink-400" />;
  if (ext === 'pdf') return <FileText size={size} className="text-red-400" />;
  if (ext === 'zip' || ext === 'rar' || ext === '7z') return <FileArchive size={size} className="text-orange-400" />;
  if (['xlsx', 'xls', 'csv'].includes(ext)) return <FileSpreadsheet size={size} className="text-green-400" />;
  if (ext === 'json') return <FileJson size={size} className="text-yellow-400" />;
  if (CODE_EXT.includes(ext)) return <FileCode size={size} className="text-accent" />;
  return <FileText size={size} className="text-light/60" />;
};

const fileUrl = (f) => (f.startsWith('http') ? f : `${API_BASE.replace('/api', '')}${f}`);

function buildTree(folders, notes) {
  const folderById = {};
  folders.forEach((f) => { folderById[f.id] = { ...f, type: 'folder', children: [], files: [] }; });
  const roots = [];
  folders.forEach((f) => {
    const node = folderById[f.id];
    if (f.parent) folderById[f.parent]?.children.push(node);
    else roots.push(node);
  });
  const rootFiles = [];
  notes.forEach((n) => {
    if (n.folder) folderById[n.folder]?.files.push(n);
    else rootFiles.push(n);
  });
  const sortNode = (n) => {
    n.children.sort((a, b) => a.name.localeCompare(b.name));
    n.files.sort((a, b) => a.title.localeCompare(b.title));
    n.children.forEach(sortNode);
  };
  roots.sort((a, b) => a.name.localeCompare(b.name));
  roots.forEach(sortNode);
  rootFiles.sort((a, b) => a.title.localeCompare(b.title));
  return { roots, rootFiles };
}

function TreeFolder({ node, depth, onFileClick, onFolderClick, activeFileId, activeFolderId, expanded, toggle }) {
  const isOpen = expanded.has(node.id);
  return (
    <div>
      <button
        onClick={() => { toggle(node.id); onFolderClick(node.id); }}
        style={{ paddingLeft: `${depth * 14 + 8}px` }}
        className={`w-full flex items-center gap-1.5 py-1 text-sm rounded ${activeFolderId === node.id ? 'bg-white/5' : 'hover:bg-white/5'}`}
      >
        {isOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
        {isOpen ? <FolderOpen size={14} className="text-accent" /> : <Folder size={14} className="text-accent" />}
        <span className="truncate font-mono text-xs text-light/80">{node.name}</span>
      </button>
      {isOpen && (
        <div>
          {node.children.map((child) => (
            <TreeFolder key={`f-${child.id}`} node={child} depth={depth + 1} onFileClick={onFileClick}
              onFolderClick={onFolderClick} activeFileId={activeFileId} activeFolderId={activeFolderId}
              expanded={expanded} toggle={toggle} />
          ))}
          {node.files.map((file) => (
            <button key={`file-${file.id}`} onClick={() => onFileClick(file)}
              style={{ paddingLeft: `${(depth + 1) * 14 + 8}px` }}
              className={`w-full flex items-center gap-1.5 py-1 text-sm rounded font-mono text-xs truncate ${
                activeFileId === file.id ? 'bg-accent/20 text-accent' : 'text-light/70 hover:bg-white/5'
              }`}>
              {iconFor(file.title)}
              <span className="truncate">{file.title}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function CodeEditor({ value, onChange, ext, readOnly }) {
  const langMap = { js: 'javascript', jsx: 'jsx', ts: 'typescript', tsx: 'tsx', py: 'python', json: 'json', css: 'css', scss: 'scss', html: 'markup', md: 'markdown', sql: 'sql', php: 'php', java: 'java', c: 'c', cpp: 'cpp', yml: 'yaml', yaml: 'yaml' };
  const lang = Prism.languages[langMap[ext]] || Prism.languages.markup;
  const syncScroll = (e) => {
    const pre = e.target.previousSibling;
    if (pre) { pre.scrollTop = e.target.scrollTop; pre.scrollLeft = e.target.scrollLeft; }
  };
  return (
    <div style={{ position: 'relative', height: '100%', width: '100%' }}>
      <pre aria-hidden="true" style={{
        margin: 0, padding: 16, position: 'absolute', inset: 0, overflow: 'auto',
        fontFamily: '"JetBrains Mono", monospace', fontSize: 13, lineHeight: 1.5,
        whiteSpace: 'pre', color: '#d4d4d4', pointerEvents: 'none',
      }} dangerouslySetInnerHTML={{ __html: Prism.highlight(value, lang, langMap[ext] || 'markup') + '<br/>' }} />
      <textarea value={value} onChange={(e) => { if (!readOnly) onChange(e.target.value); }} onScroll={syncScroll} readOnly={readOnly} spellCheck={false}
        style={{
          margin: 0, padding: 16, position: 'absolute', inset: 0, width: '100%', height: '100%',
          fontFamily: '"JetBrains Mono", monospace', fontSize: 13, lineHeight: 1.5, whiteSpace: 'pre',
          resize: 'none', background: 'transparent', color: 'transparent', caretColor: '#fff',
          outline: 'none', overflow: 'auto',
        }} />
    </div>
  );
}

function ImageViewer({ url, alt, isViewer }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-muted">
        <ImageOff size={40} />
        <p className="font-mono text-sm">This image couldn't be displayed in the browser.</p>
        {!isViewer && (
          <a href={url} target="_blank" rel="noreferrer" className="text-accent text-sm hover:underline font-mono">Download / Open in a new tab</a>
        )}
      </div>
    );
  }

  return (
    <div className="w-full h-full flex items-center justify-center p-6 bg-[#0f0f0f]">
      <img src={url} alt={alt} onError={() => setFailed(true)} className="max-w-full max-h-full object-contain rounded-lg" />
    </div>
  );
}

function PDFViewer({ url, isViewer }) {
  const [numPages, setNumPages] = useState(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [scale, setScale] = useState(1.1);
  const [error, setError] = useState('');

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-center gap-3 px-4 py-2 border-b border-black/40 shrink-0 text-xs font-mono text-light/70">
        <button onClick={() => setPageNumber((p) => Math.max(1, p - 1))} disabled={pageNumber <= 1}
          className="disabled:opacity-30 hover:text-accent"><ChevronLeft size={16} /></button>
        <span>Page {pageNumber} of {numPages || '...'}</span>
        <button onClick={() => setPageNumber((p) => Math.min(numPages || 1, p + 1))} disabled={pageNumber >= (numPages || 1)}
          className="disabled:opacity-30 hover:text-accent"><ChevronRight size={16} /></button>
        <span className="text-light/30">|</span>
        <button onClick={() => setScale((s) => Math.max(0.5, s - 0.2))} className="icon-action"><ZoomOut size={16} /></button>
        <button onClick={() => setScale((s) => Math.min(3, s + 0.2))} className="icon-action"><ZoomIn size={16} /></button>
      </div>
      <div className="flex-1 overflow-auto flex justify-center p-6 bg-[#0f0f0f]">
        {error ? (
          <div className="flex flex-col items-center justify-center gap-3 text-muted h-fit m-auto">
            <FileText size={40} />
            <p className="font-mono text-sm">Could not render this PDF.</p>
            {!isViewer && (
              <a href={url} target="_blank" rel="noreferrer" className="text-accent text-sm hover:underline font-mono">Download / Open in a new tab</a>
            )}
          </div>
        ) : (
          <Document
            file={url}
            onLoadSuccess={({ numPages }) => setNumPages(numPages)}
            onLoadError={() => setError('failed')}
            loading={<div className="flex items-center gap-2 text-muted font-mono text-sm m-auto"><Loader2 size={16} className="animate-spin" /> Loading PDF...</div>}
          >
            <Page pageNumber={pageNumber} scale={scale} renderTextLayer renderAnnotationLayer />
          </Document>
        )}
      </div>
    </div>
  );
}

function ExcelViewer({ url }) {
  const [sheets, setSheets] = useState(null);
  const [activeSheet, setActiveSheet] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setSheets(null);
    setError('');
    fetch(url)
      .then((r) => r.arrayBuffer())
      .then((buf) => {
        if (cancelled) return;
        const wb = XLSX.read(buf, { type: 'array' });
        const parsed = wb.SheetNames.map((name) => ({
          name,
          rows: XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, defval: '' }),
        }));
        setSheets(parsed);
      })
      .catch(() => !cancelled && setError('Could not parse this spreadsheet.'));
    return () => { cancelled = true; };
  }, [url]);

  if (error) return <div className="p-6 text-muted font-mono text-sm">{error}</div>;
  if (!sheets) return (
    <div className="w-full h-full flex items-center justify-center gap-2 text-muted font-mono text-sm">
      <Loader2 size={16} className="animate-spin" /> Loading spreadsheet...
    </div>
  );

  const current = sheets[activeSheet];
  const rows = current.rows.slice(0, 500);

  return (
    <div className="h-full flex flex-col">
      {sheets.length > 1 && (
        <div className="flex gap-1 px-3 pt-2 border-b border-black/40 shrink-0 overflow-x-auto">
          {sheets.map((s, i) => (
            <button key={s.name} onClick={() => setActiveSheet(i)}
              className={`px-3 py-1.5 text-xs font-mono rounded-t whitespace-nowrap ${i === activeSheet ? 'bg-white/10 text-accent' : 'text-light/50 hover:bg-white/5'}`}>
              {s.name}
            </button>
          ))}
        </div>
      )}
      <div className="flex-1 overflow-auto p-3">
        <table className="border-collapse text-xs font-mono">
          <tbody>
            {rows.map((row, ri) => (
              <tr key={ri}>
                {row.map((cell, ci) => (
                  ri === 0 ? (
                    <th key={ci} className="border border-white/10 bg-white/5 text-accent px-3 py-1.5 text-left whitespace-nowrap">{String(cell)}</th>
                  ) : (
                    <td key={ci} className="border border-white/10 px-3 py-1.5 text-light/80 whitespace-nowrap">{String(cell)}</td>
                  )
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {current.rows.length > 500 && (
          <p className="text-muted font-mono text-xs mt-3">Showing first 500 rows of {current.rows.length}. Download the file to see all rows.</p>
        )}
      </div>
    </div>
  );
}

export default function Notes() {
  const [folders, setFolders] = useState([]);
  const [notes, setNotes] = useState([]);
  const [expanded, setExpanded] = useState(new Set());
  const [activeFolderId, setActiveFolderId] = useState(null);
  const [activeFile, setActiveFile] = useState(null);
  const [editContent, setEditContent] = useState('');
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadingContent, setLoadingContent] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState('');
  const { isViewer } = useAuth();

  const load = () => {
    api.get('/note-folders/').then((r) => setFolders(r.data)).catch(() => {});
    api.get('/notes/').then((r) => setNotes(r.data)).catch(() => {});
  };
  useEffect(load, []);

  const tree = useMemo(() => buildTree(folders, notes), [folders, notes]);

  const toggleFolder = (id) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const openFile = (note) => {
    setActiveFile(note);
    setDirty(false);
    if (note.content) {
      setEditContent(note.content);
      return;
    }
    const ext = note.title.split('.').pop().toLowerCase();
    const isKnownBinary = [...IMAGE_EXT, 'pdf', 'zip', 'rar', '7z', 'xlsx', 'xls', 'exe', 'dll', 'so'].includes(ext);
    if (isKnownBinary) {
      setEditContent('');
      return;
    }
    setEditContent('');
    setLoadingContent(true);
    fetch(fileUrl(note.file))
      .then((r) => r.text())
      .then((text) => { setEditContent(text); setLoadingContent(false); })
      .catch(() => setLoadingContent(false));
  };

  const createFolder = async () => {
    if (!newFolderName) return;
    await api.post('/note-folders/', { name: newFolderName, parent: activeFolderId });
    setNewFolderName('');
    load();
  };

  const deleteFolder = async (id, e) => {
    e.stopPropagation();
    if (!confirm('Delete this folder and everything inside it?')) return;
    await api.delete(`/note-folders/${id}/`);
    if (activeFolderId === id) setActiveFolderId(null);
    load();
  };

  const deleteNote = async (id) => {
    if (!confirm('Delete this file?')) return;
    if (activeFile?.id === id) setActiveFile(null);
    await api.delete(`/notes/${id}/`);
    load();
  };

  const uploadFiles = async (fileList) => {
    setUploading(true);
    for (const file of fileList) {
      const fd = new FormData();
      fd.append('title', file.name);
      fd.append('file', file);
      if (activeFolderId) fd.append('folder', activeFolderId);
      await api.post('/notes/', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
    }
    setUploading(false);
    load();
  };

  const onFileInput = (e) => {
    if (e.target.files.length) uploadFiles(Array.from(e.target.files));
    e.target.value = '';
  };

  const extractZip = async () => {
    if (!activeFile) return;
    setMsg('Extracting...');
    try {
      const { data } = await api.post(`/notes/${activeFile.id}/extract_zip/`);
      setMsg(data.detail);
      setActiveFile(null);
      load();
    } catch (err) {
      setMsg(err.response?.data?.detail || 'Extraction failed');
    }
    setTimeout(() => setMsg(''), 3000);
  };

  const saveEdit = async () => {
    if (!activeFile) return;
    setSaving(true);
    await api.patch(`/notes/${activeFile.id}/`, { content: editContent });
    setSaving(false);
    setDirty(false);
    setNotes(notes.map((n) => (n.id === activeFile.id ? { ...n, content: editContent } : n)));
  };

  const activeExt = activeFile ? activeFile.title.split('.').pop().toLowerCase() : '';
  const isImage = IMAGE_EXT.includes(activeExt);
  const isPdf = activeExt === 'pdf';
  const isZip = activeExt === 'zip';
  const isExcel = ['xlsx', 'xls', 'csv'].includes(activeExt);
  const isEditableText = activeFile && !isImage && !isPdf && !isZip && !isExcel;

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden rounded-xl border-white/10">
      <div className="flex items-center justify-between px-4 py-2 bg-[#1e1e1e] border-b border-black/40 shrink-0">
        <span className="text-sm font-semibold flex items-center gap-2"><NotebookText size={15} className="text-accent" /> Development Notes</span>
        {msg && <span className="text-xs text-accent font-mono">{msg}</span>}
      </div>

      <div className="flex flex-1 min-h-0">
        <div className="w-72 bg-[#181818] border-r border-black/40 flex flex-col shrink-0">
          <div className="flex items-center justify-between px-3 py-3">
            <p className="text-[11px] uppercase tracking-widest text-light/40 font-bold">Explorer</p>
            <span className="text-[10px] text-muted font-mono">{activeFolderId ? 'target: selected folder' : 'target: root'}</span>
          </div>
          <div className="flex-1 overflow-y-auto px-1">
            <button onClick={() => setActiveFolderId(null)}
              className={`w-full flex items-center gap-1.5 py-1.5 px-2 text-xs font-mono rounded mb-1 ${activeFolderId === null ? 'bg-white/5 text-accent' : 'text-light/50 hover:bg-white/5'}`}>
              📁 Root
            </button>
            {tree.roots.map((node) => (
              <TreeFolder key={`f-${node.id}`} node={node} depth={0} onFileClick={openFile}
                onFolderClick={setActiveFolderId} activeFileId={activeFile?.id} activeFolderId={activeFolderId}
                expanded={expanded} toggle={toggleFolder} />
            ))}
            {tree.rootFiles.map((file) => (
              <button key={`file-${file.id}`} onClick={() => openFile(file)}
                className={`w-full flex items-center gap-1.5 py-1 pl-2 text-sm rounded font-mono text-xs truncate ${
                  activeFile?.id === file.id ? 'bg-accent/20 text-accent' : 'text-light/70 hover:bg-white/5'
                }`}>
                {iconFor(file.title)}
                <span className="truncate">{file.title}</span>
              </button>
            ))}
            {folders.length === 0 && notes.length === 0 && (
              <p className="text-muted text-xs font-mono px-3 py-2">No files yet. Upload below to get started.</p>
            )}
          </div>
          {!isViewer && (
          <div className="p-2 border-t border-black/40 space-y-1.5">
            <div className="flex gap-1.5">
              <input placeholder="New folder name" value={newFolderName} onChange={(e) => setNewFolderName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && createFolder()}
                className="flex-1 bg-white/5 border border-white/10 rounded px-2 py-1.5 text-xs outline-none font-mono" />
              <button onClick={createFolder} className="bg-accent/20 text-accent rounded px-2 hover:bg-accent/30" title="New Folder"><FolderPlus size={14} /></button>
            </div>
            <label className="flex items-center justify-center gap-2 rounded-lg px-3 py-2 bg-gradient-to-r from-primary to-secondary text-white text-xs font-bold cursor-pointer">
              <Upload size={14} /> {uploading ? 'Uploading...' : 'Upload Files'}
              <input type="file" multiple hidden onChange={onFileInput} />
            </label>
          </div>
          )}
        </div>

        <div className="flex-1 flex flex-col min-w-0 bg-[#1e1e1e]">
          {!activeFile ? (
            <div className="flex-1 flex items-center justify-center text-muted font-mono text-sm">
              Select a file from the Explorer to open it — any file type.
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between px-4 py-2 bg-[#181818] border-b border-black/40 text-xs font-mono shrink-0">
                <span className="text-light/70 flex items-center gap-2">{iconFor(activeFile.title, 14)} {activeFile.title}</span>
                <div className="flex items-center gap-2">
                  {isZip && !isViewer && (
                    <button onClick={extractZip} className="flex items-center gap-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-full px-3 py-1.5">
                      <RefreshCw size={12} /> Extract ZIP
                    </button>
                  )}
                  {isEditableText && !isViewer && (
                    <button onClick={saveEdit} disabled={!dirty || saving}
                      className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 font-bold ${dirty ? 'bg-gradient-to-r from-primary to-secondary text-white' : 'bg-white/5 text-light/30'}`}>
                      <Save size={12} /> {saving ? 'Saving...' : 'Save'}
                    </button>
                  )}
                  {!isViewer && (
                    <a href={fileUrl(activeFile.file)} target="_blank" rel="noreferrer" title="Download" className="icon-action text-light/50"><Download size={16} /></a>
                  )}
                  {!isViewer && (
                    <button onClick={() => deleteNote(activeFile.id)} title="Delete" className="icon-action icon-action-danger text-light/50"><Trash2 size={16} /></button>
                  )}
                </div>
              </div>

              <div className="flex-1 overflow-auto">
                {isImage && <ImageViewer url={fileUrl(activeFile.file)} alt={activeFile.title} isViewer={isViewer} />}

                {isPdf && <PDFViewer url={fileUrl(activeFile.file)} isViewer={isViewer} />}

                {isExcel && <ExcelViewer url={fileUrl(activeFile.file)} />}

                {isEditableText && loadingContent && (
                  <div className="w-full h-full flex items-center justify-center gap-2 text-muted font-mono text-sm">
                    <Loader2 size={16} className="animate-spin" /> Loading file...
                  </div>
                )}

                {isEditableText && !loadingContent && (
                  <CodeEditor value={editContent} onChange={(v) => { setEditContent(v); setDirty(true); }} ext={activeExt} readOnly={isViewer} />
                )}

                {!isImage && !isPdf && !isExcel && !isEditableText && (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-4 text-muted">
                    {iconFor(activeFile.title, 48)}
                    <p className="font-mono text-sm">Preview not available for this file type ({activeExt || 'unknown'})</p>
                    {!isViewer && (
                      <a href={fileUrl(activeFile.file)} target="_blank" rel="noreferrer"
                        className="text-accent text-sm hover:underline font-mono">Download / Open in a new tab</a>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}