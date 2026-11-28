import { CheckCircle2, ClipboardCheck, Eye, FileText, RotateCcw, AlertTriangle, type LucideIcon } from "lucide-react";
import { STATUS_META, type ReportStatus } from "@/lib/types";

const ICONS: Record<ReportStatus, LucideIcon> = {
  reported: FileText,
  reviewed: Eye,
  in_progress: ClipboardCheck,
  done: CheckCircle2,
  follow_up: RotateCcw,
};

const TONES: Record<ReportStatus, string> = {
  reported: "bg-canvas text-muted",
  reviewed: "bg-amber-soft text-amber",
  in_progress: "bg-brand-soft text-brand-strong",
  done: "bg-brand-soft text-brand-strong",
  follow_up: "bg-amber-soft text-amber",
};

interface StatusBadgeProps {
  status: ReportStatus;
  isPriority?: boolean;
}

export function StatusBadge({ status, isPriority = false }: StatusBadgeProps) {
  const Icon = ICONS[status];
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[11px] font-semibold ${TONES[status]}`}>
        <Icon size={13} aria-hidden="true" />
        {STATUS_META[status].label}
      </span>
      {isPriority ? (
        <span className="inline-flex items-center gap-1 rounded-full bg-danger-soft px-2 py-1 text-[11px] font-bold text-danger">
          <AlertTriangle size={13} aria-hidden="true" />
          Prioritas
        </span>
      ) : null}
    </div>
  );
}
