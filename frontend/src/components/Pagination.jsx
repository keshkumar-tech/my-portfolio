export default function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-center gap-2 mt-6">
      <button disabled={page === 1} onClick={() => onChange(page - 1)}
        className="px-3 py-1.5 rounded-lg border border-white/10 disabled:opacity-30 hover:border-accent">
        Prev
      </button>
      <span className="text-sm text-muted font-mono">Page {page} of {totalPages}</span>
      <button disabled={page === totalPages} onClick={() => onChange(page + 1)}
        className="px-3 py-1.5 rounded-lg border border-white/10 disabled:opacity-30 hover:border-accent">
        Next
      </button>
    </div>
  );
}
