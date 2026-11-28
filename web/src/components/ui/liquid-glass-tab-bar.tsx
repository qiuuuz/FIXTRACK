import { useState, type ReactNode } from "react";
import { ClipboardList, Images, LayoutDashboard } from "lucide-react";

export interface LiquidGlassTabBarProps {
  /** Labels for the three in-page navigation links. */
  labels?: [string, string, string];
  /** Optional icons; falls back to inline SVGs. */
  icons?: [ReactNode, ReactNode, ReactNode];
  /** Link selected on mount (0-2). */
  defaultIndex?: number;
  /** Called when a navigation link is clicked. */
  onChange?: (index: number) => void;
  /** Accessible name for the navigation. */
  ariaLabel?: string;
  /** IDs of the page sections linked by navigation. */
  controls?: [string, string, string];
  className?: string;
}

const DefaultIcons: [ReactNode, ReactNode, ReactNode] = [
  <LayoutDashboard size={18} />,
  <ClipboardList size={18} />,
  <Images size={18} />,
];

export function LiquidGlassTabBar({
  labels = ["Ringkasan", "Laporan", "Galeri"],
  icons = DefaultIcons,
  defaultIndex = 0,
  onChange,
  ariaLabel = "Navigasi tampilan",
  controls = ["ringkasan", "laporan", "galeri"],
  className = "",
}: LiquidGlassTabBarProps) {
  const initial = Math.max(0, Math.min(2, defaultIndex));
  const [selected, setSelected] = useState(initial);

  const select = (n: number) => {
    const next = Math.max(0, Math.min(2, n));
    setSelected(next);
    onChange?.(next);
  };

  return (
    <nav aria-label={ariaLabel} className={`mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 ${className}`}>
      <div className="flex w-full items-center gap-1 overflow-x-auto py-2 sm:w-fit sm:gap-2">
        {labels.map((label, i) => (
          <a
            key={label}
            href={`#${controls[i]}`}
            aria-current={selected === i ? "location" : undefined}
            className={`inline-flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-lg px-1 text-[11px] font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus sm:flex-none sm:gap-2 sm:px-4 sm:text-sm ${
              selected === i
                ? "bg-brand-soft text-brand-strong"
                : "text-muted hover:bg-canvas hover:text-ink"
            }`}
            onClick={() => select(i)}
          >
            <span className="shrink-0 [&>svg]:block [&>svg]:text-current" aria-hidden="true">{icons[i]}</span>
            <span>{label}</span>
          </a>
        ))}
      </div>
    </nav>
  );
}

export default LiquidGlassTabBar;
