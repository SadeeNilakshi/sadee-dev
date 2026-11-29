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
 * A section header with the site's heading entrance: the title rises out of a
 * mask, an emerald hairline draws out beneath it, then the subtitle settles in.
 * Plays once; fully visible without JavaScript or under reduced motion.
 * Typography stays exactly what each section already used.
 */
export default function SectionHeading({ title, subtitle, className = "", titleClassName = "", subtitleClassName = "" }: Props) {
  return (
    <Reveal variant="heading" className={className}>
      <h2 className={titleClassName}>
        <span className="sx-mask">
          <span>{title}</span>
        </span>
      </h2>
      <span aria-hidden className="sx-hairline" />
      {subtitle && <p className={`sx-sub ${subtitleClassName}`}>{subtitle}</p>}
    </Reveal>
  );
}
