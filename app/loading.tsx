import type { CSSProperties } from "react";
import InfinityMark from "./components/motion/InfinityMark";

const NAME = "Sadeesha";
const TLD = ".dev";

/** Shown while the page's data (stats, CV, projects) loads from Firestore. */
export default function Loading() {
  let i = 0;
  const letter = (ch: string, className = "") => (
    <span
      key={i}
      className={`sx-letter ${className}`}
      style={{ "--sx-delay": `${250 + i++ * 45}ms` } as CSSProperties}
    >
      {ch}
    </span>
  );

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center gap-8 bg-[#0F0E16]"
    >
      <span className="sr-only">Loading Sadeesha.dev</span>

      {/* soft emerald aura behind the mark */}
      <div aria-hidden className="pointer-events-none absolute h-[320px] w-[320px] rounded-full bg-[#00E586]/10 blur-[110px]" />

      {/* the site's ∞, with a light running it while the page loads */}
      <InfinityMark className="sx-loader-mark" />

      {/* wordmark: letters settle in one by one */}
      <p aria-hidden className="relative font-lato text-lg tracking-[0.25em] text-white/85">
        {Array.from(NAME).map((ch) => letter(ch))}
        {Array.from(TLD).map((ch) => letter(ch, "text-[#00E586]"))}
      </p>
    </div>
  );
}
