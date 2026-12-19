import { cn } from "@/lib/utils";

type RotatingRibbonProps = {
  items: readonly string[];
  className?: string;
};

/**
 * Seamless infinite marquee ribbon sitting flush at the base of the Hero.
 * Pauses gently on hover and stops automatically under prefers-reduced-motion.
 */
export function RotatingRibbon({ items, className }: RotatingRibbonProps) {
  const repeated = [...items, ...items, ...items, ...items];

  return (
    <div
      aria-label="Key highlights"
      className={cn(
        "group relative w-full overflow-hidden border-y-[1.5px] border-[#092414] bg-[#13502D] py-3 text-[#EAF6ED] select-none",
        className,
      )}
    >
      <div className="sr-marquee-track flex w-max items-center gap-8 whitespace-nowrap group-hover:[animation-play-state:paused]">
        {[0, 1].map((loopIndex) => (
          <ul
            key={loopIndex}
            aria-hidden={loopIndex === 1}
            className="flex shrink-0 items-center gap-8 pr-8"
          >
            {repeated.map((item, idx) => (
              <li
                key={`${loopIndex}-${idx}-${item}`}
                className="inline-flex items-center gap-3 text-[13px] font-semibold tracking-wide sm:text-sm"
              >
                <span
                  aria-hidden="true"
                  className="size-1.5 rounded-full bg-[#FFD926]"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
