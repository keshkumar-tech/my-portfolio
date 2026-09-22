import React, { useEffect, useState, useMemo, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import * as SimpleCodeEditor from "react-simple-code-editor";

import Prism from "prismjs";

// IMPORTANT:
// markup-templating must be loaded before languages which depend on it.
import "prismjs/components/prism-markup-templating";

import "prismjs/components/prism-jsx";
import "prismjs/components/prism-typescript";
import "prismjs/components/prism-tsx";
import "prismjs/components/prism-python";
import "prismjs/components/prism-json";
import "prismjs/components/prism-css";
import "prismjs/components/prism-scss";
import "prismjs/components/prism-markup";
import "prismjs/components/prism-bash";
import "prismjs/components/prism-sql";
import "prismjs/components/prism-php";
import "prismjs/components/prism-java";
import "prismjs/components/prism-c";
import "prismjs/components/prism-cpp";
import "prismjs/components/prism-yaml";
import "prismjs/components/prism-markdown";

import "prismjs/themes/prism-tomorrow.css";

import api, { API_BASE } from "../../api/axios";
import { useAuth } from "../../context/AuthContext";

import {
  FileCode,
  ChevronRight,
  ChevronDown,
  Folder,
  FolderOpen,
  Save,
  X,
  FileJson,
  FileText,
  FileImage,
  Archive as ArchiveIcon,
  RefreshCw,
  Code2,
} from "lucide-react";

// ---------- helpers ----------

const prismLangFor = (language) => {
  const normalized = String(language || "")
    .toLowerCase()
    .trim();

  const map = {
    javascript: Prism.languages.javascript,
    js: Prism.languages.javascript,

    jsx: Prism.languages.jsx || Prism.languages.javascript,

    typescript: Prism.languages.typescript,
    ts: Prism.languages.typescript,

    tsx: Prism.languages.tsx || Prism.languages.typescript,

    python: Prism.languages.python,
    py: Prism.languages.python,

    json: Prism.languages.json,

    css: Prism.languages.css,
    scss: Prism.languages.scss,

    markup: Prism.languages.markup,
    html: Prism.languages.markup,
    htm: Prism.languages.markup,
    xml: Prism.languages.markup,

    bash: Prism.languages.bash,
    shell: Prism.languages.bash,
    sh: Prism.languages.bash,

    sql: Prism.languages.sql,

    php: Prism.languages.php,

    java: Prism.languages.java,

    c: Prism.languages.c,

    cpp: Prism.languages.cpp,

    yaml: Prism.languages.yaml,
    yml: Prism.languages.yaml,

    markdown: Prism.languages.markdown,
    md: Prism.languages.markdown,
  };

  // If language is not available, use markup.
  return map[normalized] || Prism.languages.markup || {};
};

const prismLanguageName = (language) => {
  const normalized = String(language || "")
    .toLowerCase()
    .trim();

  const aliases = {
    js: "javascript",
    jsx: "jsx",
    ts: "typescript",
    tsx: "tsx",
    py: "python",
    html: "markup",
    htm: "markup",
    xml: "markup",
    shell: "bash",
    sh: "bash",
    yml: "yaml",
    md: "markdown",
  };

  return aliases[normalized] || normalized || "text";
};

function SimpleEditor({ value, onValueChange, highlight, style, readOnly }) {
  const taRef = useRef(null);
  const preRef = useRef(null);

  const syncScroll = () => {
    if (preRef.current && taRef.current) {
      preRef.current.scrollTop = taRef.current.scrollTop;
      preRef.current.scrollLeft = taRef.current.scrollLeft;
    }
  };

  const handleKeyDown = (e) => {
    if (readOnly) return;
    if (e.key === "Tab") {
      e.preventDefault();

      const ta = taRef.current;

      if (!ta) return;

      const start = ta.selectionStart;
      const end = ta.selectionEnd;

      const newValue = value.substring(0, start) + "  " + value.substring(end);

      onValueChange(newValue);

      requestAnimationFrame(() => {
        if (taRef.current) {
          taRef.current.selectionStart = taRef.current.selectionEnd = start + 2;
        }
      });
    }
  };

  const sharedStyle = {
    margin: 0,
    padding: 16,
    border: 0,
    fontFamily: style?.fontFamily || "monospace",
    fontSize: style?.fontSize || 13,
    lineHeight: 1.5,
    whiteSpace: "pre",
    wordWrap: "normal",
  };

  return (
    <div
      style={{
        position: "relative",
        minHeight: "100%",
        width: "100%",
      }}
    >
      <pre
        ref={preRef}
        aria-hidden="true"
        style={{
          ...sharedStyle,
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          overflow: "auto",
          color: style?.color || "#d4d4d4",
          pointerEvents: "none",
        }}
      >
        <code
          dangerouslySetInnerHTML={{
            __html: highlight(value) + "<br />",
          }}
        />
      </pre>

      <textarea
        ref={taRef}
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        onScroll={syncScroll}
        onKeyDown={handleKeyDown}
        readOnly={readOnly}
        spellCheck={false}
        style={{
          ...sharedStyle,
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          width: "100%",
          height: "100%",
          resize: "none",
          background: "transparent",
          color: "transparent",
          caretColor: "#fff",
          outline: "none",
          overflow: "auto",
        }}
      />
    </div>
  );
}

const iconFor = (filename, isBinary) => {
  const ext = filename.split(".").pop().toLowerCase();

  if (["png", "jpg", "jpeg", "gif", "webp", "ico", "svg"].includes(ext)) {
    return <FileImage size={15} className="text-pink-400" />;
  }

  if (ext === "json") {
    return <FileJson size={15} className="text-yellow-400" />;
  }

  if (ext === "zip") {
    return <ArchiveIcon size={15} className="text-orange-400" />;
  }

  if (["js", "jsx"].includes(ext)) {
    return <FileCode size={15} className="text-yellow-300" />;
  }

  if (["ts", "tsx"].includes(ext)) {
    return <FileCode size={15} className="text-blue-400" />;
  }

  if (ext === "py") {
    return <FileCode size={15} className="text-green-400" />;
  }

  if (ext === "html" || ext === "htm") {
    return <FileCode size={15} className="text-orange-400" />;
  }

  if (ext === "css" || ext === "scss") {
    return <FileCode size={15} className="text-sky-400" />;
  }

  if (isBinary) {
    return <FileText size={15} className="text-muted" />;
  }

  return <FileCode size={15} className="text-light/60" />;
};

function buildTree(folders, files) {
  const folderById = {};

  folders.forEach((f) => {
    folderById[f.id] = {
      ...f,
      type: "folder",
      children: [],
      files: [],
    };
  });

  const roots = [];

  folders.forEach((f) => {
    const node = folderById[f.id];

    if (f.parent) {
      folderById[f.parent]?.children.push(node);
    } else {
      roots.push(node);
    }
  });

  const rootFiles = [];

  files.forEach((file) => {
    const node = {
      ...file,
      type: "file",
    };

    if (file.folder) {
      folderById[file.folder]?.files.push(node);
    } else {
      rootFiles.push(node);
    }
  });

  const sortNode = (n) => {
    n.children.sort((a, b) => a.name.localeCompare(b.name));

    n.files.sort((a, b) => a.filename.localeCompare(b.filename));

    n.children.forEach(sortNode);
  };

  roots.sort((a, b) => a.name.localeCompare(b.name));

  roots.forEach(sortNode);

  rootFiles.sort((a, b) => a.filename.localeCompare(b.filename));

  return {
    roots,
    rootFiles,
  };
}

function TreeFolder({
  node,
  depth,
  onFileClick,
  activeFileId,
  expanded,
  toggle,
}) {
  const isOpen = expanded.has(node.id);

  return (
    <div>
      <button
        onClick={() => toggle(node.id)}
        style={{
          paddingLeft: `${depth * 14 + 8}px`,
        }}
        className="w-full flex items-center gap-1.5 py-1 text-sm text-light/80 hover:bg-white/5 rounded"
      >
        {isOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}

        {isOpen ? (
          <FolderOpen size={14} className="text-accent" />
        ) : (
          <Folder size={14} className="text-accent" />
        )}

        <span className="truncate font-mono text-xs">{node.name}</span>
      </button>

      {isOpen && (
        <div>
          {node.children.map((child) => (
            <TreeFolder
              key={`f-${child.id}`}
              node={child}
              depth={depth + 1}
              onFileClick={onFileClick}
              activeFileId={activeFileId}
              expanded={expanded}
              toggle={toggle}
            />
          ))}

          {node.files.map((file) => (
            <button
              key={`file-${file.id}`}
              onClick={() => onFileClick(file)}
              style={{
                paddingLeft: `${(depth + 1) * 14 + 8}px`,
              }}
              className={`w-full flex items-center gap-1.5 py-1 text-sm rounded font-mono text-xs truncate ${
                activeFileId === file.id
                  ? "bg-accent/20 text-accent"
                  : "text-light/70 hover:bg-white/5"
              }`}
            >
              {iconFor(file.filename, file.is_binary)}

              <span className="truncate">{file.filename}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function CodeViewer() {
  const { isViewer } = useAuth();
  const [searchParams] = useSearchParams();
  const projectId = searchParams.get("project");
  const fileId = searchParams.get("file");

  const [projects, setProjects] = useState([]);
  const [activeProject, setActiveProject] = useState(null);

  const [folders, setFolders] = useState([]);
  const [files, setFiles] = useState([]);

  const [openTabs, setOpenTabs] = useState([]);
  const [activeFileId, setActiveFileId] = useState(null);

  const [content, setContent] = useState("");
  const [dirty, setDirty] = useState(false);

  const [expanded, setExpanded] = useState(new Set());

  const [newFileName, setNewFileName] = useState("");

  const [extracting, setExtracting] = useState(false);

  const [msg, setMsg] = useState("");

  // Keep this because your project already imports it.
  const Editor = SimpleCodeEditor.default || SimpleCodeEditor;

  useEffect(() => {
    api
      .get("/projects/")
      .then((r) => setProjects(r.data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!projectId || !projects.length) return;

    const proj = projects.find((p) => String(p.id) === projectId);
    if (proj) openProject(proj);
  }, [projectId, projects]);

  // Auto-open a specific file when arriving via ?project=<id>&file=<id>
  useEffect(() => {
    if (!fileId || !files.length) return;

    const match = files.find((f) => String(f.id) === fileId);
    if (match && activeFileId !== match.id) openFile(match);
  }, [fileId, files, activeFileId]);

  const loadTree = (projectId) => {
    api
      .get(`/project-folders/?project=${projectId}`)
      .then((r) => setFolders(r.data))
      .catch(() => {});

    api
      .get(`/project-files/?project=${projectId}`)
      .then((r) => setFiles(r.data))
      .catch(() => {});
  };

  const openProject = (p) => {
    setActiveProject(p);
    setFolders([]);
    setFiles([]);
    setOpenTabs([]);
    setActiveFileId(null);
    setContent("");
    setDirty(false);
    loadTree(p.id);
  };

  const tree = useMemo(() => buildTree(folders, files), [folders, files]);

  const toggleFolder = (id) => {
    setExpanded((prev) => {
      const next = new Set(prev);

      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }

      return next;
    });
  };

  const openFile = (file) => {
    if (!openTabs.find((t) => t.id === file.id)) {
      setOpenTabs([...openTabs, file]);
    }

    setActiveFileId(file.id);
    setContent(file.content || "");
    setDirty(false);
  };

  const closeTab = (id, e) => {
    e.stopPropagation();

    const remaining = openTabs.filter((t) => t.id !== id);

    setOpenTabs(remaining);

    if (activeFileId === id) {
      const next = remaining[remaining.length - 1];

      if (next) {
        setActiveFileId(next.id);
        setContent(next.content || "");
        setDirty(false);
      } else {
        setActiveFileId(null);
        setContent("");
        setDirty(false);
      }
    }
  };

  const switchTab = (file) => {
    setActiveFileId(file.id);
    setContent(file.content || "");
    setDirty(false);
  };

  const activeFile = openTabs.find((t) => t.id === activeFileId);

  const saveFile = async () => {
    if (!activeFile) return;

    try {
      await api.patch(`/project-files/${activeFile.id}/`, {
        content,
      });

      const updateList = (list) =>
        list.map((f) =>
          f.id === activeFile.id
            ? {
                ...f,
                content,
              }
            : f,
        );

      setOpenTabs(updateList(openTabs));
      setFiles(updateList(files));

      setDirty(false);
      setMsg("Saved");

      setTimeout(() => setMsg(""), 1500);
    } catch (err) {
      setMsg(err.response?.data?.detail || "Save failed");
    }
  };

  const createFile = async () => {
    if (!newFileName || !activeProject) {
      return;
    }

    try {
      const { data } = await api.post("/project-files/", {
        project: activeProject.id,
        filename: newFileName,
        content: "",
        language: "text",
      });

      setFiles([...files, data]);
      setNewFileName("");

      openFile(data);
    } catch (err) {
      setMsg(err.response?.data?.detail || "File creation failed");
    }
  };

  const runExtract = async () => {
    if (!activeProject) return;

    setExtracting(true);
    setMsg("");

    try {
      const { data } = await api.post(
        `/projects/${activeProject.id}/extract_zip/`,
      );

      setMsg(data.detail);

      loadTree(activeProject.id);

      setOpenTabs([]);
      setActiveFileId(null);
      setContent("");
      setDirty(false);
    } catch (err) {
      setMsg(err.response?.data?.detail || "Extraction failed");
    }

    setExtracting(false);
  };

  const downloadUrl = (file) => {
    if (!file.uploaded_file) {
      return "#";
    }

    return file.uploaded_file.startsWith("http")
      ? file.uploaded_file
      : `${API_BASE.replace("/api", "")}${file.uploaded_file}`;
  };

  /*
   * IMPORTANT:
   * This is the safe Prism highlight function.
   *
   * It prevents the editor from crashing when:
   * - language is missing
   * - language is "text"
   * - backend sends an alias like "js"
   * - Prism grammar is unavailable
   */
  const highlightCode = (code) => {
    if (!activeFile) {
      return Prism.util.encode(code || "");
    }

    const language = prismLanguageName(activeFile.language);

    const grammar = prismLangFor(activeFile.language);

    try {
      if (!grammar) {
        return Prism.util.encode(code || "");
      }

      return Prism.highlight(code || "", grammar, language);
    } catch (error) {
      console.error("Prism highlighting error:", error);

      // Never crash the complete CodeViewer.
      return Prism.util.encode(code || "");
    }
  };

  if (!activeProject) {
    return (
      <div>
        <h1 className="text-2xl font-bold mb-6">Code Viewer</h1>

        <div className="grid md:grid-cols-3 gap-5">
          {projects.map((p) => (
            <button
              key={p.id}
              onClick={() => openProject(p)}
              className="panel-vivid accent-a glass rounded-2xl p-6 text-left hover:-translate-y-1 transition-transform"
            >
              <FileCode className="text-accent mb-3" size={26} />

              <p className="font-bold">{p.title}</p>

              {p.zip_file && (
                <p className="text-muted text-xs font-mono mt-1">
                  ZIP uploaded
                </p>
              )}
            </button>
          ))}

          {projects.length === 0 && (
            <p className="text-muted font-mono text-sm">No projects yet.</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden rounded-xl border-white/10">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 bg-[#1e1e1e] border-b border-black/40 shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              setActiveProject(null);
              setOpenTabs([]);
              setActiveFileId(null);
              setContent("");
              setDirty(false);
            }}
            className="text-accent text-xs font-mono"
          >
            ← All Projects
          </button>

          <span className="text-light/40">|</span>

          <span className="text-sm font-semibold flex items-center gap-2">
            <Code2 size={15} className="text-accent" />

            {activeProject.title}
          </span>
        </div>

        <div className="flex items-center gap-3">
          {msg && <span className="text-xs text-accent font-mono">{msg}</span>}

          {activeProject.zip_file && !isViewer && (
            <button
              onClick={runExtract}
              disabled={extracting}
              className="flex items-center gap-1.5 text-xs bg-white/5 hover:bg-white/10 border border-white/10 rounded-full px-3 py-1.5"
            >
              <RefreshCw
                size={12}
                className={extracting ? "animate-spin" : ""}
              />

              {extracting ? "Extracting..." : "Extract / Re-sync ZIP"}
            </button>
          )}
        </div>
      </div>

      {/* Main */}
      <div className="flex flex-1 min-h-0">
        {/* Explorer */}
        <div className="w-64 bg-[#181818] border-r border-black/40 flex flex-col shrink-0">
          <p className="text-[11px] uppercase tracking-widest text-light/40 font-bold px-3 py-3">
            Explorer
          </p>

          <div className="flex-1 overflow-y-auto px-1">
            {tree.roots.map((node) => (
              <TreeFolder
                key={`f-${node.id}`}
                node={node}
                depth={0}
                onFileClick={openFile}
                activeFileId={activeFileId}
                expanded={expanded}
                toggle={toggleFolder}
              />
            ))}

            {tree.rootFiles.map((file) => (
              <button
                key={`file-${file.id}`}
                onClick={() => openFile(file)}
                className={`w-full flex items-center gap-1.5 py-1 pl-2 text-sm rounded font-mono text-xs truncate ${
                  activeFileId === file.id
                    ? "bg-accent/20 text-accent"
                    : "text-light/70 hover:bg-white/5"
                }`}
              >
                {iconFor(file.filename, file.is_binary)}

                <span className="truncate">{file.filename}</span>
              </button>
            ))}

            {folders.length === 0 && files.length === 0 && (
              <p className="text-muted text-xs font-mono px-3 py-2">
                {activeProject.zip_file
                  ? 'Click "Extract / Re-sync ZIP" above to load files.'
                  : "No files yet. Upload a ZIP in All Projects, or add a file below."}
              </p>
            )}
          </div>

          {/* New File */}
          {!isViewer && (
          <div className="flex gap-1.5 p-2 border-t border-black/40">
            <input
              placeholder="new_file.js"
              value={newFileName}
              onChange={(e) => setNewFileName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && createFile()}
              className="flex-1 bg-white/5 border border-white/10 rounded px-2 py-1.5 text-xs outline-none font-mono"
            />

            <button
              onClick={createFile}
              className="bg-accent/20 text-accent rounded px-2 hover:bg-accent/30 text-xs"
            >
              +
            </button>
          </div>
          )}
        </div>

        {/* Editor */}
        <div className="flex-1 flex flex-col min-w-0 bg-[#1e1e1e]">
          {/* Tabs */}
          {openTabs.length > 0 && (
            <div className="flex items-center bg-[#181818] border-b border-black/40 overflow-x-auto shrink-0">
              {openTabs.map((t) => (
                <button
                  key={t.id}
                  onClick={() => switchTab(t)}
                  className={`flex items-center gap-2 px-4 py-2 text-xs font-mono border-r border-black/40 whitespace-nowrap ${
                    activeFileId === t.id
                      ? "bg-[#1e1e1e] text-white"
                      : "text-light/50 hover:bg-white/5"
                  }`}
                >
                  {iconFor(t.filename, t.is_binary)}

                  {t.filename}

                  {dirty && activeFileId === t.id && " ●"}

                  <X
                    size={12}
                    onClick={(e) => closeTab(t.id, e)}
                    className="hover:text-red-400"
                  />
                </button>
              ))}
            </div>
          )}

          {/* File */}
          {activeFile ? (
            activeFile.is_binary ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-4 text-muted">
                <FileImage size={40} />

                <p className="font-mono text-sm">
                  Binary file — preview not available
                </p>

                <a
                  href={downloadUrl(activeFile)}
                  target="_blank"
                  rel="noreferrer"
                  className="text-accent text-sm hover:underline font-mono"
                >
                  Download / Open file
                </a>
              </div>
            ) : (
              <>
                {/* File toolbar */}
                <div className="flex items-center justify-between px-4 py-1.5 bg-[#1e1e1e] border-b border-black/40 text-[11px] text-light/40 font-mono shrink-0">
                  <span>
                    {activeProject.title} / {activeFile.filename}
                  </span>

                  {!isViewer && (
                    <button
                      onClick={saveFile}
                      disabled={!dirty}
                      className={`flex items-center gap-1.5 rounded px-3 py-1 ${
                        dirty
                          ? "bg-gradient-to-r from-primary to-secondary text-white"
                          : "text-light/30"
                      }`}
                    >
                      <Save size={12} />
                      Save {dirty && "(unsaved)"}
                    </button>
                  )}
                </div>

                {/* Code editor */}
                <div className="flex-1 overflow-auto">
                  <SimpleEditor
                    value={content}
                    readOnly={isViewer}
                    onValueChange={(v) => {
                      if (isViewer) return;
                      setContent(v);
                      setDirty(true);
                    }}
                    highlight={highlightCode}
                    style={{
                      fontFamily: '"JetBrains Mono", monospace',
                      fontSize: 13,
                      color: "#d4d4d4",
                    }}
                  />
                </div>
              </>
            )
          ) : (
            <div className="flex-1 flex items-center justify-center text-muted font-mono text-sm">
              Select a file from the Explorer to view/edit its code
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
