import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, Download, FileText, Loader2, ShieldCheck, X } from 'lucide-react';
import { appendDownloadFlag, extractPdfFileName } from '../hooks/usePrimaryResume';

/**
 * Professional confirmation modal shown before downloading any Resume PDF.
 * Triggers a clean blob-based file download after user confirmation and
 * stays fully accessible (backdrop click, Escape key, dark & light themes).
 */
export default function ResumeDownloadModal({
  open,
  onClose,
  resumeUrl,
  resumeTitle = 'Kesh Kumar — Full Stack Developer Resume',
}) {
  const [downloading, setDownloading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const fileName = extractPdfFileName(resumeUrl);

  useEffect(() => {
    if (!open) {
      setDownloading(false);
      setDone(false);
      setError('');
      return;
    }

    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !downloading) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, downloading, onClose]);

  if (!open) return null;

  const handleConfirmDownload = async () => {
    if (!resumeUrl || downloading) return;
    setDownloading(true);
    setError('');

    const targetUrl = appendDownloadFlag(resumeUrl);

    try {
      const response = await fetch(targetUrl);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = fileName;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);

      setDone(true);
      setTimeout(() => {
        onClose();
      }, 750);
    } catch {
      // Fallback: direct anchor download in case CORS blocks fetch on an external URL
      try {
        const link = document.createElement('a');
        link.href = targetUrl;
        link.download = fileName;
        link.rel = 'noopener noreferrer';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setDone(true);
        setTimeout(() => onClose(), 750);
      } catch {
        setError('Could not download the resume PDF right now. Please try again.');
      }
    } finally {
      setDownloading(false);
    }
  };

  const modal = (
    <div
      className="scrim-in fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-md p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="resume-download-title"
      onClick={() => {
        if (!downloading) onClose();
      }}
    >
      <div
        className="modal-vivid accent-a w-full max-w-md rounded-2xl bg-darkCard border border-white/15 shadow-2xl p-6 sm:p-7 text-light"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-start justify-between gap-4 mb-5">
          <div className="flex items-center gap-3.5">
            <span className="icon-vivid accent-a w-11 h-11 shrink-0 rounded-xl">
              <FileText size={20} />
            </span>
            <div>
              <h3 id="resume-download-title" className="text-lg sm:text-xl font-bold leading-snug">
                Download Resume?
              </h3>
              <p className="text-xs text-muted mt-0.5">
                Confirm before saving the PDF file
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={downloading}
            aria-label="Close dialog"
            className="icon-action text-muted hover:text-light disabled:opacity-40"
          >
            <X size={18} />
          </button>
        </div>

        {/* File info preview card */}
        <div className="rounded-xl bg-white/5 border border-white/10 p-4 mb-5">
          <div className="flex items-center justify-between gap-3 mb-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-primary/20 text-accent border border-accent/30">
              PDF Document
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-400">
              <ShieldCheck size={13} /> Verified Resume
            </span>
          </div>
          <p className="font-semibold text-sm text-light leading-snug">
            {resumeTitle}
          </p>
          <p className="text-xs font-mono text-muted mt-1 truncate">
            {fileName}
          </p>
        </div>

        <p className="text-sm text-muted leading-relaxed mb-6">
          Do you want to download <span className="text-light font-medium">{fileName}</span> to your device?
        </p>

        {error && (
          <p className="text-xs text-red-400 mb-4 font-medium">{error}</p>
        )}

        {/* Action buttons */}
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={downloading}
            className="btn-ghost-vivid rounded-full px-5 py-2.5 text-sm font-semibold border border-white/20 text-light/90 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirmDownload}
            disabled={downloading || done || !resumeUrl}
            className="btn-vivid rounded-full px-6 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-primary to-secondary shadow-lg shadow-primary/25 flex items-center justify-center gap-2 disabled:opacity-70"
          >
            {done ? (
              <>
                <CheckCircle2 size={16} /> Downloaded!
              </>
            ) : downloading ? (
              <>
                <Loader2 size={16} className="animate-spin" /> Downloading...
              </>
            ) : (
              <>
                <Download size={16} /> Confirm & Download
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
}
