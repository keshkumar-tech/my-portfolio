import { ChevronLeft, ChevronRight } from 'lucide-react';

/** Accent hues cycled across the numbered page buttons (see index.css). */
const ACCENTS = ['accent-a', 'accent-b', 'accent-c', 'accent-d', 'accent-e', 'accent-f'];

/**
 * Builds a compact page list with ellipses, e.g. 1 … 4 [5] 6 … 20.
 * Always shows the first and last page so the user can jump to either end.
 */
function pageWindow(page, totalPages) {
  const pages = new Set([1, totalPages, page]);
  pages.add(Math.max(1, page - 1));
  pages.add(Math.min(totalPages, page + 1));

  const sorted = [...pages].sort((a, b) => a - b);
  const out = [];
  let prev = 0;
  for (const p of sorted) {
    if (prev && p - prev > 1) out.push('gap');
    out.push(p);
    prev = p;
  }
  return out;
}

/**
 * Colourful animated pager.
 *
 * Same contract as before (page / totalPages / onChange, and renders nothing
 * for a single page), so every admin screen that already uses it picks up the
 * new look with no per-page changes.
 */
export default function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null;

  const items = pageWindow(page, totalPages);
  let numberIndex = -1;

  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-center gap-2 mt-6">
      <button type="button" disabled={page === 1} onClick={() => onChange(page - 1)}
        className="btn-vivid accent-a flex items-center gap-1 px-3 py-1.5 rounded-lg border-white/10 text-sm font-medium disabled:opacity-30 disabled:pointer-events-none hover:border-accent transition-all">
        <ChevronLeft size={15} /> Prev
      </button>
      {/* Numbered pages — each gets its own accent hue, the active one the
          brand gradient. `pageWindow` inserts 'gap' entries for the ellipses. */}
      <div className="flex items-center gap-1.5">
        {items.map((it, i) => {
          if (it === 'gap') {
            return (
              <span key={`gap-${i}`} className="px-1 text-muted font-mono text-sm select-none">
                …
              </span>
            );
          }
          numberIndex += 1;
          const accentHue = ACCENTS[numberIndex % ACCENTS.length];
          const isActive = it === page;
          return (
            <button
              key={it}
              type="button"
              onClick={() => onChange(it)}
              aria-current={isActive ? 'page' : undefined}
              className={
                isActive
                  ? 'pop-in btn-vivid min-w-9 h-9 px-2 rounded-lg bg-gradient-to-r from-primary to-secondary text-white text-sm font-bold shadow-lg shadow-primary/30'
                  : `chip-hover ${accentHue} min-w-9 h-9 px-2 rounded-lg border-white/10 text-light/70 hover:text-white text-sm font-medium transition-all`
              }
            >
              {it}
            </button>
          );
        })}
      </div>

      <span className="text-sm text-muted font-mono px-1">Page {page} of {totalPages}</span>
      <button type="button" disabled={page === totalPages} onClick={() => onChange(page + 1)}
        className="btn-vivid accent-f flex items-center gap-1 px-3 py-1.5 rounded-lg border-white/10 text-sm font-medium disabled:opacity-30 disabled:pointer-events-none hover:border-accent transition-all">
        Next <ChevronRight size={15} />
      </button>
    </nav>
  );
}
