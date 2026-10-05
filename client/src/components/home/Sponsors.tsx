const COPIES_PER_TRACK = 3;
const SECONDS_PER_ITEM = 5;

export function Sponsors({
  label,
  items,
}: {
  label: string;
  items: string[];
}) {
  const sequence = Array.from(
    { length: items.length * COPIES_PER_TRACK },
    (_, i) => items[i % items.length],
  );

  return (
    <section aria-label={label} className="bg-background py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <p className="text-center font-serif text-lg text-accent italic">
          {label}
        </p>
        <div className="mt-6 overflow-hidden border-y border-accent/25 py-8 [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)] sm:py-10">
          <div
            style={{ animationDuration: `${sequence.length * SECONDS_PER_ITEM}s` }}
            className="flex w-max motion-safe:animate-[marquee_linear_infinite] rtl:[--marquee-direction:1]"
          >
            {[0, 1].map((copy) => (
              <ul
                key={copy}
                aria-hidden={copy === 1 ? true : undefined}
                className="flex shrink-0 items-center gap-12 pe-12 sm:gap-16 sm:pe-16"
              >
                {sequence.map((item, i) => (
                  <li
                    key={i}
                    aria-hidden={copy === 0 && i >= items.length ? true : undefined}
                    className="flex items-center gap-12 sm:gap-16"
                  >
                    <span className="font-serif text-lg font-semibold tracking-[0.18em] whitespace-nowrap text-navy-800/75 uppercase sm:text-xl dark:text-beige-100/75">
                      {item}
                    </span>
                    <span
                      aria-hidden="true"
                      className="size-1.5 rotate-45 bg-accent/60"
                    />
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
