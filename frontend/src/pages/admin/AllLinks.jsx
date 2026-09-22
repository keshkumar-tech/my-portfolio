import { useEffect, useState } from "react";
import api from "../../api/axios";
import { Plus, Trash2, Pencil, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import {
  FaLinkedin,
  FaGithub,
  FaYoutube,
  FaInstagram,
  FaXTwitter,
  FaFacebook,
  FaGlobe,
  FaLink,
  FaWhatsapp,
  FaDribbble,
  FaBehance,
  FaTelegram,
} from "react-icons/fa6";

// Known platforms -> { icon key, display label, react-icon component }
export const PLATFORM_OPTIONS = [
  { key: "linkedin", label: "LinkedIn", Icon: FaLinkedin },
  { key: "github", label: "GitHub", Icon: FaGithub },
  { key: "youtube", label: "YouTube", Icon: FaYoutube },
  { key: "instagram", label: "Instagram", Icon: FaInstagram },
  { key: "twitter", label: "Twitter / X", Icon: FaXTwitter },
  { key: "facebook", label: "Facebook", Icon: FaFacebook },
  { key: "whatsapp", label: "WhatsApp", Icon: FaWhatsapp },
  { key: "telegram", label: "Telegram", Icon: FaTelegram },
  { key: "dribbble", label: "Dribbble", Icon: FaDribbble },
  { key: "behance", label: "Behance", Icon: FaBehance },
  { key: "website", label: "Website / Portfolio", Icon: FaGlobe },
  { key: "custom", label: "Custom", Icon: FaLink },
];

export const iconForPlatform = (iconKey) => {
  const found = PLATFORM_OPTIONS.find((p) => p.key === iconKey);
  return found ? found.Icon : FaLink;
};

export default function AllLinks() {
  const [links, setLinks] = useState([]);
  const [modal, setModal] = useState(null); // null = closed, {} = new, {...} = editing
  const { isViewer } = useAuth();

  const load = () =>
    api
      .get("/links/")
      .then((r) => setLinks(r.data))
      .catch(() => {});
  useEffect(() => {
    load();
  }, []);

  const remove = async (id) => {
    if (!window.confirm("Delete this link? This cannot be undone.")) return;
    await api.delete(`/links/${id}/`);
    load();
  };

  const save = async (form, id) => {
    if (id) await api.patch(`/links/${id}/`, form);
    else await api.post("/links/", form);
    setModal(null);
    load();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">All Links</h1>
        {!isViewer && (
          <button
            onClick={() => setModal({})}
            className="flex items-center gap-2 btn-primary-vivid accent-a rounded-full px-4 py-2 text-white text-sm font-bold"
          >
            <Plus size={16} /> Add Link
          </button>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {links.map((l) => {
          const Icon = iconForPlatform(l.icon);
          return (
            <div
              key={l.id}
              className="panel-vivid accent-a glass rounded-xl p-4 flex items-center justify-between"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Icon className="text-accent shrink-0" size={20} />
                <div className="min-w-0">
                  <p className="font-semibold">{l.platform}</p>
                  <a
                    href={l.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-muted text-xs font-mono hover:underline truncate block"
                  >
                    {l.url}
                  </a>
                </div>
              </div>
              {!isViewer && (
                <div className="flex items-center gap-3 shrink-0">
                  <button
                    onClick={() => setModal(l)}
                    className="icon-action text-light/50"
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    onClick={() => remove(l.id)}
                    className="icon-action icon-action-danger text-light/50"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              )}
            </div>
          );
        })}
        {links.length === 0 && (
          <p className="text-muted font-mono text-sm">No links yet.</p>
        )}
      </div>

      {modal && (
        <LinkModal link={modal} onClose={() => setModal(null)} onSave={save} />
      )}
    </div>
  );
}

function LinkModal({ link, onClose, onSave }) {
  const existing = PLATFORM_OPTIONS.find((p) => p.key === link.icon);
  const [platformKey, setPlatformKey] = useState(existing?.key || "custom");
  const [platformLabel, setPlatformLabel] = useState(link.platform || "");
  const [url, setUrl] = useState(link.url || "");

  const handlePlatformChange = (key) => {
    setPlatformKey(key);
    const opt = PLATFORM_OPTIONS.find((p) => p.key === key);
    if (opt && opt.key !== "custom") setPlatformLabel(opt.label);
    else setPlatformLabel("");
  };

  const handleSave = () => {
    if (!platformLabel || !url) return;
    onSave({ platform: platformLabel, url, icon: platformKey }, link.id);
  };

  return (
    <div className="scrim-in fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-6">
      <div className="modal-vivid panel-vivid accent-b glass rounded-2xl p-8 max-w-md w-full relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-light/70 hover:text-white"
        >
          <X />
        </button>
        <h2 className="text-xl font-bold mb-4">
          {link.id ? "Edit Link" : "Add Link"}
        </h2>
        <div className="space-y-3">
          <div>
            <label className="text-xs text-muted font-mono mb-1 block">
              Platform
            </label>
            <select
              value={platformKey}
              onChange={(e) => handlePlatformChange(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 outline-none"
            >
              {PLATFORM_OPTIONS.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          {platformKey === "custom" && (
            <div>
              <label className="text-xs text-muted font-mono mb-1 block">
                Custom Label
              </label>
              <input
                placeholder="e.g. My Blog"
                value={platformLabel}
                onChange={(e) => setPlatformLabel(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 outline-none focus:border-accent"
              />
            </div>
          )}

          <div>
            <label className="text-xs text-muted font-mono mb-1 block">
              URL
            </label>
            <input
              placeholder="https://..."
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 outline-none focus:border-accent"
            />
          </div>

          <button
            onClick={handleSave}
            className="btn-primary-vivid accent-a w-full rounded-full py-3 text-white font-bold mt-2"
          >
            Save Link
          </button>
        </div>
      </div>
    </div>
  );
}
