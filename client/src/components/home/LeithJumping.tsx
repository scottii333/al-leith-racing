import { ComingSoonButton } from "@/components/shared/ComingSoonButton";
import { Reveal } from "@/components/shared/Reveal";

/** A show-jumping fence: two uprights, striped poles, and the dashed arc of a jump over it. */
function FenceArt() {
  return (
    <svg
      viewBox="0 0 400 300"
      aria-hidden="true"
      className="h-auto w-full max-w-md overflow-visible"
    >
      {/* The dashed arc of a jump, drawing itself in as the section appears. */}
      <path
        d="M20 262 C 110 262, 130 40, 200 40 S 290 262, 380 262"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeDasharray="2 10"
        pathLength={1}
        className="opacity-50"
      />
      <g className="transition-[opacity,translate] delay-300 duration-1000 ease-out group-data-[reveal=hidden]/reveal:translate-y-6 group-data-[reveal=hidden]/reveal:opacity-0 motion-reduce:transition-none">
        {/* Ground */}
        <line
          x1="0"
          y1="262"
          x2="400"
          y2="262"
          stroke="currentColor"
          strokeWidth={2}
          className="opacity-40"
        />
        {/* Uprights */}
        <rect x="76" y="118" width="10" height="144" fill="currentColor" />
        <rect x="314" y="118" width="10" height="144" fill="currentColor" />
        {/* Poles: red and plain stripes */}
        {[128, 170, 212].map((y, row) => (
          <g key={y}>
            {Array.from({ length: 8 }, (_, i) => (
              <rect
                key={i}
                x={86 + i * 28.5}
                y={y}
                width="28.5"
                height="16"
                className={
                  (i + row) % 2 === 0
                    ? "fill-red-600"
                    : "fill-current opacity-90"
                }
              />
            ))}
          </g>
        ))}
        {/* Upright caps */}
        <circle cx="81" cy="112" r="8" className="fill-red-600" />
        <circle cx="319" cy="112" r="8" className="fill-red-600" />
      </g>
    </svg>
  );
}

/**
 * The homepage's Leith Jumping teaser: a full-width navy band with the name
 * in large type and a fence illustration. Its own page is still to come, so
 * the button shows the "coming soon" message for now.
 */
export function LeithJumping({
  eyebrow,
  heading,
  text,
  badge,
  cta,
  comingSoon,
}: {
  eyebrow: string;
  heading: string;
  text: string;
  badge: string;
  cta: string;
  comingSoon: string;
}) {
  return (
    <section
      aria-labelledby="leith-jumping-heading"
      className="keep-light relative overflow-hidden bg-primary py-20 text-primary-foreground sm:py-24 lg:py-32 dark:bg-beige-50 dark:text-navy-900"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-10 start-1/2 -translate-x-1/2 font-serif text-[9rem] leading-none font-semibold tracking-tighter whitespace-nowrap text-transparent uppercase select-none [-webkit-text-stroke:1px_currentColor] opacity-10 sm:text-[14rem] lg:text-[20rem] rtl:translate-x-1/2"
      >
        {heading}
      </span>

      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16 lg:px-8">
        <Reveal className="group/reveal">
          <p className="flex items-center gap-4 font-serif text-lg text-red-300 italic dark:text-red-600">
            {eyebrow}
            <span
              aria-hidden="true"
              className="h-px w-16 bg-current opacity-40"
            />
          </p>
          <h2
            id="leith-jumping-heading"
            className="mt-4 font-serif text-5xl leading-[1.02] font-semibold tracking-tight text-balance sm:text-6xl lg:text-7xl"
          >
            {heading}
          </h2>
          <p className="mt-6 max-w-[46ch] text-lg text-pretty opacity-80">
            {text}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <ComingSoonButton
              comingSoon={comingSoon}
              className="inline-flex h-12 items-center justify-center bg-beige-50 px-7 text-sm font-semibold text-navy-900 transition-colors hover:bg-beige-200 dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/90"
            >
              {cta}
            </ComingSoonButton>
            <span className="inline-flex items-center gap-2 border border-current/30 px-3 py-1.5 font-mono text-[11px] tracking-[0.15em] uppercase">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-red-500 motion-safe:animate-pulse"
              />
              {badge}
            </span>
          </div>
        </Reveal>

        <Reveal
          delay={150}
          className="group/reveal flex justify-center lg:justify-end"
        >
          <FenceArt />
        </Reveal>
      </div>
    </section>
  );
}
