import { cn } from "@/lib/utils";

type HandwrittenUnderlineProps = {
  className?: string;
  color?: string;
  centered?: boolean;
};

/**
 * Hand-drawn sketchy double-underline SVG inspired by Root Square.
 */
export function HandwrittenUnderline({
  className,
  color = "#13502D",
  centered = false,
}: HandwrittenUnderlineProps) {
  return (
    <svg
      viewBox="0 0 220 16"
      fill="none"
      aria-hidden="true"
      className={cn(
        "h-3.5 w-48 shrink-0 sm:w-56",
        centered && "mx-auto",
        className,
      )}
    >
      <path
        d="M3 8.5C58 2.5 148 2 216 6.5C142 8.5 64 10.5 22 13C88 10.5 156 10.5 204 13.5"
        stroke={color}
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
