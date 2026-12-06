import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

const CIRCUMFERENCE = 2 * Math.PI * 44;

export default function Preloader() {
  const prefersReducedMotion = useReducedMotion();
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (!visible) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const duration = prefersReducedMotion ? 260 : 1250;
    const start = performance.now();
    let rafId = 0;
    let closeTimer = 0;
    let pageLoaded = document.readyState === "complete";

    const onLoad = () => {
      pageLoaded = true;
    };
    if (!pageLoaded) {
      window.addEventListener("load", onLoad, { once: true });
    }

    const tick = (now) => {
      const elapsed = now - start;
      const raw = Math.min(1, elapsed / duration);
      // Smooth easeOutCubic curve for refined deceleration near 100%
      const eased = 1 - Math.pow(1 - raw, 3);
      const capped = pageLoaded ? eased : Math.min(0.92, eased);
      const pct = Math.round(capped * 100);
      setProgress(pct);

      if (raw < 1 || (!pageLoaded && elapsed < 2400)) {
        rafId = requestAnimationFrame(tick);
      } else {
        setProgress(100);
        closeTimer = window.setTimeout(() => {
          setVisible(false);
        }, prefersReducedMotion ? 60 : 220);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(closeTimer);
      window.removeEventListener("load", onLoad);
      document.body.style.overflow = prevOverflow;
    };
  }, [prefersReducedMotion, visible]);

  const strokeOffset = CIRCUMFERENCE * (1 - progress / 100);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="status"
          aria-live="polite"
          aria-label="Loading portfolio"
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            y: prefersReducedMotion ? 0 : -18,
            transition: {
              duration: prefersReducedMotion ? 0.18 : 0.55,
              ease: [0.22, 1, 0.36, 1],
            },
          }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-dark px-6 select-none overflow-hidden"
        >
          {/* Subtle atmospheric ambient backdrop matching Hero */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-28 -left-28 w-96 h-96 rounded-full bg-primary/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 -right-28 w-96 h-96 rounded-full bg-secondary/20 blur-3xl"
          />

          <motion.div
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 flex flex-col items-center text-center"
          >
            {/* Geometric monogram ring */}
            <div className="relative w-24 h-24 mb-6 flex items-center justify-center">
              <svg
                viewBox="0 0 100 100"
                className="w-full h-full -rotate-90"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="preloader-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#8B5CF6" />
                    <stop offset="50%" stopColor="#EC4899" />
                    <stop offset="100%" stopColor="#22D3EE" />
                  </linearGradient>
                </defs>
                <circle
                  cx="50"
                  cy="50"
                  r="44"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="text-light/10"
                />
                <motion.circle
                  cx="50"
                  cy="50"
                  r="44"
                  fill="none"
                  stroke="url(#preloader-ring-grad)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeDasharray={CIRCUMFERENCE}
                  initial={{ strokeDashoffset: CIRCUMFERENCE }}
                  animate={{ strokeDashoffset: strokeOffset }}
                  transition={{ duration: 0.08, ease: "linear" }}
                />
              </svg>

              <span className="absolute font-heading text-2xl font-extrabold tracking-tight gradient-text-animated">
                KK
              </span>
            </div>

            {/* Identity */}
            <p className="font-heading text-xl sm:text-2xl font-bold tracking-tight text-light">
              Kesh Kumar
            </p>
            <p className="text-sm text-muted mt-1 tracking-wide">
              Full Stack Developer
            </p>

            {/* Precision hairline progress bar + tabular counter */}
            <div className="w-56 sm:w-64 mt-7">
              <div className="h-[2px] w-full rounded-full bg-light/10 overflow-hidden">
                <motion.div
                  className="h-full w-full origin-left rounded-full hero-gradient"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: progress / 100 }}
                  transition={{ duration: 0.08, ease: "linear" }}
                />
              </div>
              <div className="flex items-center justify-between mt-2.5 text-xs text-muted">
                <span>Portfolio</span>
                <span className="font-mono tabular-nums text-light/80">
                  {String(progress).padStart(2, "0")}%
                </span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
