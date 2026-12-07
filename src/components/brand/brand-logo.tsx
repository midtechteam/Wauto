import { cn } from "@/lib/utils";

const SIZE_CLASSES = {
  sm: "h-7 w-7 rounded-lg p-1",
  md: "h-9 w-9 rounded-xl p-1",
  lg: "h-12 w-12 rounded-2xl p-1.5",
} as const;

interface BrandLogoProps {
  size?: keyof typeof SIZE_CLASSES;
  showBadge?: boolean;
  className?: string;
}

/**
 * Primary brand mark rendered from the square logo asset.
 * Uses `object-contain` inside a square box so original proportions
 * are always preserved without stretching, and sits in a crisp white
 * badge by default for reliable contrast across light and dark modes.
 */
export function BrandLogo({
  size = "md",
  showBadge = true,
  className,
}: BrandLogoProps) {
  return (
    <div
      className={cn(
        "relative inline-flex shrink-0 aspect-square items-center justify-center overflow-hidden select-none",
        SIZE_CLASSES[size],
        showBadge &&
          "bg-white ring-1 ring-primary/20 shadow-sm shadow-primary/15",
        className,
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- static 1:1 brand mark rendered directly for instant paint and zero distortion */}
      <img
        src="/brand-logo.png"
        alt="wacrm logo"
        className="h-full w-full object-contain"
        draggable={false}
      />
    </div>
  );
}
