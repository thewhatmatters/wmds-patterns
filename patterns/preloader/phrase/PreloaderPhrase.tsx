/**
 * Preloader — Phrase: a short opening screen over the page's first load, after Santalarch's: a sentence that
 * arrives a few words at a time across one line, a small "Loading 63%" label, then the screen lifts away to the page
 * (the page is already in the HTML under it).
 *
 * It is honest and short. The count follows the time the phrases take and holds at 99% until the page has really
 * loaded; it never holds longer than `maxMs` after the phrases end. It shows once per browser session, so a second
 * page or a return visit never sees it, and not at all with reduced motion or without JavaScript. While it shows the
 * page behind it is inert, and the page can't scroll. Motion (motion.dev, `motion/react`, the WMDS peer) draws the
 * words and the lift.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@thewhatmatters/wmds";

export interface PreloaderPhraseProps {
  /** The phrases, one after another, 1–3. Each is 2–5 short parts that arrive in order across one line. */
  phrases: string[][];
  /** The small label beside the percentage. Default "Loading". */
  label?: string;
  /** Milliseconds each phrase stays on screen. Default 1100. */
  phraseMs?: number;
  /** The longest the screen waits for the page after its phrases end, in milliseconds. Default 2500. */
  maxMs?: number;
  /** Key for sessionStorage, so it shows once per session. Default "wmds-preloader". */
  storageKey?: string;
  /** The page itself. It's rendered, and readable, from the first byte. */
  children: ReactNode;
  className?: string;
}

/* Every class is written out in full (never interpolated) so Tailwind sees it. */

const screenClasses = "fixed inset-0 z-50 bg-[var(--color-background-body)] text-fg";
const rowClasses = "grid-page absolute inset-x-0 top-1/2 -translate-y-1/2";
const phraseRowClasses = "col-span-full flex flex-wrap items-baseline gap-x-6 gap-y-2 md:justify-between";
const partClasses = "type-heading-2 text-fg";
const footClasses = "grid-page absolute inset-x-0 bottom-8 md:bottom-12";
const labelClasses = "col-span-full flex items-baseline gap-3 type-eyebrow text-muted";
const numberClasses = "min-w-[3ch] text-fg tabular-nums";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const EASE_LIFT = [0.77, 0, 0.175, 1] as const;

export function PreloaderPhrase({ phrases, label = "Loading", phraseMs = 1100, maxMs = 2500, storageKey = "wmds-preloader", children, className }: PreloaderPhraseProps) {
  // The server renders the screen, so there's no flash of the page; the client takes it away at once when it isn't needed.
  const [visible, setVisible] = useState(true);
  // True when the screen was never needed (seen already, or reduced motion): it goes without the lift.
  const [skipped, setSkipped] = useState(false);
  const [started, setStarted] = useState(false);
  const [phrase, setPhrase] = useState(0);
  const [percent, setPercent] = useState(0);
  const loaded = useRef(false);

  useEffect(() => {
    const seen = (() => {
      try {
        return sessionStorage.getItem(storageKey) === "1";
      } catch {
        return false;
      }
    })();
    if (seen || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setSkipped(true);
      setVisible(false);
      return;
    }
    setStarted(true);

    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";

    const onLoad = () => {
      loaded.current = true;
    };
    if (document.readyState === "complete") onLoad();
    else window.addEventListener("load", onLoad, { once: true });

    const total = phrases.length * phraseMs;
    const start = performance.now();
    let frame = 0;
    let timer = 0;
    function tick(now: number) {
      const elapsed = now - start;
      setPhrase(Math.min(phrases.length - 1, Math.floor(elapsed / phraseMs)));
      const timed = Math.min(1, elapsed / total) * 100;
      // Until the page has really loaded, hold at 99%.
      const shown = loaded.current ? timed : Math.min(99, timed);
      setPercent(Math.floor(shown));
      if (timed >= 100 && (loaded.current || elapsed > total + maxMs)) {
        setPercent(100);
        // Marked seen only when it has finished (React's dev double-run of this effect would otherwise skip it).
        try {
          sessionStorage.setItem(storageKey, "1");
        } catch {
          /* private mode: it just shows again next time */
        }
        // Let the 100% be read for a beat before the screen lifts.
        timer = window.setTimeout(() => setVisible(false), 250);
        return;
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      window.removeEventListener("load", onLoad);
      root.style.overflow = overflow;
    };
  }, [phrases.length, phraseMs, maxMs, storageKey]);

  // Give the page its scroll back once the screen has gone (the effect's cleanup also does when it unmounts).
  useEffect(() => {
    if (!visible) document.documentElement.style.overflow = "";
  }, [visible]);

  const parts = phrases[phrase] ?? [];

  return (
    <div className={cn("relative w-full", className)} data-pattern="preloader-phrase">
      {/* Without JavaScript the screen could never lift: hide it. */}
      <noscript>
        <style>{"[data-preloader]{display:none!important}"}</style>
      </noscript>

      <div inert={visible && started ? true : undefined}>{children}</div>

      <AnimatePresence custom={skipped}>
        {visible ? (
          <motion.div
            key="screen"
            data-preloader=""
            role="status"
            className={screenClasses}
            initial={false}
            custom={skipped}
            variants={{
              gone: (instant: boolean) => (instant ? { opacity: 0, transition: { duration: 0 } } : { y: "-100%", transition: { duration: 0.7, ease: EASE_LIFT } }),
            }}
            exit="gone"
          >
            <span className="sr-only">{label}</span>
            <div className={rowClasses} aria-hidden="true" data-slot="phrase">
              <AnimatePresence mode="wait">
                <motion.p key={phrase} className={phraseRowClasses} exit={{ opacity: 0, transition: { duration: 0.2 } }}>
                  {parts.map((part, i) => (
                    <motion.span
                      key={part + i}
                      className={partClasses}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0, transition: { delay: i * 0.14, duration: 0.45, ease: EASE_OUT } }}
                    >
                      {part}
                    </motion.span>
                  ))}
                </motion.p>
              </AnimatePresence>
            </div>
            <div className={footClasses} aria-hidden="true">
              <p className={labelClasses} data-slot="count">
                <span>{label}</span>
                <span className={numberClasses}>{percent}%</span>
              </p>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
