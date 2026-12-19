import { GraduationCapMark } from "@/components/brand";
import { cn } from "@/lib/utils";

type AppLogoLoaderProps = {
  label?: string;
  fullScreen?: boolean;
  className?: string;
};

/**
 * Centered Tusome graduation-cap loading indicator used across route
 * transitions and initial workspace hydration.
 */
export function AppLogoLoader({
  label = "Loading Tusome",
  fullScreen = false,
  className,
}: AppLogoLoaderProps) {
  return (
    <div
      role="status"
      aria-label={label}
      className={cn(
        "flex flex-col items-center justify-center gap-3 text-center",
        fullScreen ? "min-h-svh w-full bg-sr-tint" : "py-14",
        className,
      )}
    >
      <div className="relative flex size-16 items-center justify-center">
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full border-2 border-[#15B54D]/25 border-t-[#15B54D] animate-spin motion-reduce:animate-none"
        />
        <GraduationCapMark className="h-7 w-9 animate-pulse motion-reduce:animate-none" />
      </div>
      <span className="font-display text-2xl tracking-tight text-foreground">Tusome</span>
      <span className="sr-only">{label}</span>
    </div>
  );
}
