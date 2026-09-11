import { useEffect, useRef, useState } from "react";
import { Sun, Moon, Monitor, Check, ChevronDown } from "lucide-react";
import { useTheme } from "../context/ThemeContext";

const OPTIONS = [
  { key: "light", label: "Light", icon: Sun, hint: "Bright theme" },
  { key: "dark", label: "Dark", icon: Moon, hint: "Dim theme" },
  { key: "system", label: "System", icon: Monitor, hint: "Match device" },
];

/**
 * Premium theme switcher. A circular glass button showing the active theme
 * icon, which opens a small menu to pick Light / Dark / System.
 *
 * `compact` renders icon-only styling for tight spots (e.g. the navbar on
 * small screens); the menu still opens the same way.
 */
export default function ThemeToggle({ compact = false, align = "right" }) {
  const { mode, setMode, isDark } = useTheme();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  // Close on outside click / Escape
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const ActiveIcon = OPTIONS.find((o) => o.key === mode)?.icon || Moon;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Change theme"
        title="Change theme"
        className={`group relative inline-flex items-center ${
          compact ? "gap-0" : "gap-2"
        } rounded-full glass px-2.5 py-2 text-light/80 hover:text-accent transition-colors`}
      >
        {/* Soft brand glow behind the icon */}
        <span className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-r from-primary/25 to-secondary/25 opacity-0 group-hover:opacity-100 blur-[6px] transition-opacity" />

        <span className="relative flex h-5 w-5 items-center justify-center">
          <ActiveIcon
            size={17}
            className="transition-transform duration-300 group-hover:rotate-12"
          />
        </span>

        {!compact && (
          <span className="relative hidden sm:inline text-xs font-semibold capitalize">
            {mode}
          </span>
        )}

        <ChevronDown
          size={13}
          className={`relative transition-transform duration-200 ${open ? "rotate-180" : ""} ${compact ? "hidden sm:block" : ""}`}
        />
      </button>

      {open && (
        <div
          role="menu"
          className={`absolute z-[60] mt-2 w-44 overflow-hidden rounded-2xl glass shadow-2xl shadow-black/40 ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          <p className="px-3 pt-3 pb-1 text-[10px] font-mono uppercase tracking-widest text-muted">
            Theme
          </p>
          {OPTIONS.map(({ key, label, icon: Icon, hint }) => {
            const active = mode === key;
            return (
              <button
                key={key}
                role="menuitemradio"
                aria-checked={active}
                onClick={() => {
                  setMode(key);
                  setOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm text-left transition-colors ${
                  active
                    ? "text-accent font-semibold bg-white/5"
                    : "text-light/80 hover:text-accent hover:bg-white/5"
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                    active
                      ? "bg-gradient-to-br from-primary to-secondary text-white"
                      : "bg-white/5 text-light/70"
                  }`}
                >
                  <Icon size={14} />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block leading-tight">{label}</span>
                  <span className="block text-[10px] font-mono text-muted leading-tight">
                    {hint}
                  </span>
                </span>
                {active && <Check size={14} className="text-accent shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
