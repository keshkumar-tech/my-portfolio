import { useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
import { FileText, Loader2 } from "lucide-react";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

/**
 * Renders the first page of a PDF as a real cover thumbnail.
 *
 * Document cards used to show a generic "PDF" glyph, which told you the file
 * type but not *which* file it was. Rendering page 1 gives an actual cover, so a
 * marksheet or a book is recognisable at a glance.
 *
 * Falls back to the labelled placeholder if the PDF cannot be parsed, so a
 * single corrupt file never breaks the grid.
 */
export default function PdfCover({ url, title }) {
  const [state, setState] = useState("loading"); // loading | ready | failed

  if (state === "failed") {
    return (
      <span className="w-full h-full flex-col items-center justify-center gap-2 text-muted bg-code">
        <FileText size={32} className="text-accent" />
        <span className="text-[11px] font-mono uppercase tracking-widest">
          PDF
        </span>
      </span>
    );
  }

  return (
    <span className="pdf-cover-wrap bg-white">
      {state === "loading" && (
        <span className="absolute inset-0 z-10 flex items-center justify-center bg-code">
          <Loader2 size={20} className="animate-spin text-accent" />
        </span>
      )}

      <Document
        file={url}
        loading=""
        onLoadSuccess={() => setState("ready")}
        onLoadError={() => setState("failed")}
        onSourceError={() => setState("failed")}
        // Only the first page is ever rendered - the cover.
        noData=""
      >
        {/* Only page 1 is rendered - it is the cover. The CSS scales it to
            fill the card's preview strip and crops from the top. */}
        <Page
          pageNumber={1}
          width={420}
          renderTextLayer={false}
          renderAnnotationLayer={false}
          loading=""
          onRenderError={() => setState("failed")}
          className="pdf-cover-page"
        />
      </Document>
    </span>
  );
}
