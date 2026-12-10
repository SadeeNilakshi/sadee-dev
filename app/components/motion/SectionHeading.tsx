import type { CSSProperties } from "react";
import Reveal from "./Reveal";

type Props = {
  title: string;
  subtitle?: string;
  /** Wrapper classes (alignment, spacing) — each section keeps its own. */
  className?: string;
  titleClassName?: string;
  subtitleClassName?: string;
};

/**
 * A section header in the site's motion language: each word of the title rises out of
 * its own mask, one after another; a pen-tool stroke draws itself beneath it and its
 * two anchor points click into place; then the subtitle settles in. A "∞" in a title
 * is set in emerald. Plays once; fully visible without JavaScript or under reduced
 * motion. Typography stays what each section already used.
 */
export default function SectionHeading({ title, subtitle, className = "", titleClassName = "", subtitleClassName = "" }: Props) {
  const words = title.split(" ");
  return (
    <Reveal variant="heading" className={className}>
      <h2 className={titleClassName}>
        {words.map((word, i) => (
          <span key={i}>
            <span className="sx-mask">
              <span className={word === "∞" ? "sx-h-inf" : undefined} style={{ "--i": i } as CSSProperties}>
                {word}
              </span>
            </span>
            {i < words.length - 1 ? " " : null}
          </span>
        ))}
      </h2>
      <span aria-hidden className="sx-pen" style={{ "--n": words.length } as CSSProperties}>
        <svg viewBox="0 0 96 12" fill="none">
          <path d="M3 8.5C22 2.5 38 10.5 50 6.5S78 2 93 5.5" pathLength={1} />
        </svg>
        <i className="sx-pen-a sx-pen-a1" />
        <i className="sx-pen-a sx-pen-a2" />
      </span>
      {subtitle && <p className={`sx-sub ${subtitleClassName}`}>{subtitle}</p>}
    </Reveal>
  );
}
