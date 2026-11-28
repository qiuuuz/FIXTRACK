import { AlertTriangle, CheckCircle2, ClipboardList, Clock3, type LucideIcon } from "lucide-react";
import type { Report } from "@/lib/types";

interface SummaryCardsProps {
  reports: Report[];
}

interface Card {
  label: string;
  value: number;
  hint: string;
  icon: LucideIcon;
  tone: "brand" | "amber" | "danger" | "neutral";
}

const TONES: Record<Card["tone"], string> = {
  brand: "bg-brand-soft text-brand-strong",
  amber: "bg-amber-soft text-amber",
  danger: "bg-danger-soft text-danger",
  neutral: "bg-canvas text-muted",
};

export function SummaryCards({ reports }: SummaryCardsProps) {
  const total = reports.length;
  const open = reports.filter((report) => report.status !== "done").length;
  const priority = reports.filter((report) => report.is_priority && report.status !== "done").length;
  const done = reports.filter((report) => report.status === "done").length;

  const cards: Card[] = [
    { label: "Semua laporan", value: total, hint: "Semua laporan tercatat", icon: ClipboardList, tone: "neutral" },
    { label: "Perlu ditangani", value: open, hint: "Belum berstatus selesai", icon: Clock3, tone: "amber" },
    { label: "Prioritas tinggi", value: priority, hint: "Ditetapkan oleh petugas", icon: AlertTriangle, tone: "danger" },
    { label: "Selesai", value: done, hint: "Ditandai selesai oleh petugas", icon: CheckCircle2, tone: "brand" },
  ];

  return (
    <section aria-label="Ringkasan laporan" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <article key={card.label} className="glass-panel rounded-card border border-line bg-surface p-4">
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-semibold text-muted">{card.label}</p>
              <span className={`grid size-8 place-items-center rounded-lg ${TONES[card.tone]}`}>
                <Icon size={16} aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 text-3xl font-bold tracking-tight tabular-nums">{card.value}</p>
            <p className="mt-1 text-[11px] text-muted">{card.hint}</p>
          </article>
        );
      })}
    </section>
  );
}
