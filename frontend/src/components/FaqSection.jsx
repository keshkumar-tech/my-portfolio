import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import Reveal from "./Reveal";
import api from "../api/axios";

/** Vivid accent classes (index.css) cycled so every FAQ card has its own hue. */
const ACCENTS = [
  "accent-a",
  "accent-b",
  "accent-c",
  "accent-d",
  "accent-e",
  "accent-f",
];

/**
 * Animated FAQ accordion for the home page.
 *
 * Questions come from the backend (`/faqs/`) so the owner adds, edits, reorders
 * and hides them from the admin — no code change needed. Each card carries its
 * own colour and a gradient left rail; tapping the question toggles the answer
 * with a smooth height/opacity transition and a rotating +/× icon.
 *
 * Answers are rendered with `whitespace-pre-line` so line breaks typed in the
 * admin are preserved.
 */
export default function FaqSection({
  heading = "Frequently Asked Questions",
  subheading,
}) {
  const [faqs, setFaqs] = useState([]);
  const [openId, setOpenId] = useState(null);

  useEffect(() => {
    api
      .get("/faqs/")
      .then((r) => setFaqs(r.data))
      .catch(() => {});
  }, []);

  // Nothing published yet — hide the whole section rather than show an empty
  // heading, so the page never looks unfinished.
  if (!faqs.length) return null;

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 py-7 sm:py-10">
      <Reveal>
        <h2 className="text-2xl sm:text-3xl font-bold mb-2">{heading}</h2>
        <span className="headline-bar mb-3" />
        {subheading && <p className="text-muted mb-6">{subheading}</p>}
      </Reveal>

      <div className="space-y-4">
        {faqs.map((f, i) => {
          const open = openId === f.id;
          const accent = ACCENTS[i % ACCENTS.length];
          return (
            <Reveal key={f.id} delay={i * 0.04}>
              <div
                data-open={open ? "true" : "false"}
                className={`faq-item card-vivid ${accent} relative overflow-hidden rounded-2xl border-white/10 bg-darkCard/60 backdrop-blur-xl`}
              >
                {/* Colourful rail that brightens when the answer is open. */}
                <span
                  aria-hidden="true"
                  className={`faq-rail bar-vivid ${accent} absolute left-0 top-0 bottom-0 w-1 rounded-full`}
                />

                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={`faq-answer-${f.id}`}
                  onClick={() => setOpenId(open ? null : f.id)}
                  className="w-full flex items-start gap-3 sm:gap-4 text-left px-4 sm:px-6 py-4 sm:py-5"
                >
                  <span className="font-mono text-xs text-accent pt-1 shrink-0">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="flex-1 font-semibold text-base md:text-lg leading-snug">
                    {f.question}
                  </span>
                  <span
                    className={`faq-chevron grid h-8 w-8 shrink-0 place-items-center rounded-full border ${
                      open
                        ? "bg-gradient-to-r from-primary to-secondary border-transparent text-white"
                        : "border-white/15 text-accent"
                    }`}
                  >
                    <Plus size={16} />
                  </span>
                </button>

                {open && (
                  <div
                    id={`faq-answer-${f.id}`}
                    className="faq-answer px-4 sm:px-6 pb-5 sm:pb-6 pl-10 sm:pl-[3.75rem] text-muted leading-relaxed whitespace-pre-line"
                  >
                    {f.answer}
                  </div>
                )}
              </div>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}
