import { History } from "lucide-react";
import type { ReportAction } from "@/lib/types";
import { formatDate } from "@/lib/format";

const ACTION_LABEL: Record<ReportAction["action_type"], string> = {
  report_created: "Laporan dibuat",
  status_change: "Status diubah",
  priority_change: "Prioritas diubah",
  action_note: "Catatan tindakan",
};

export function ActionHistory({ actions }: { actions: ReportAction[] }) {
  return (
    <section aria-labelledby="history-heading">
      <h3 id="history-heading" className="flex items-center gap-2 text-sm font-bold">
        <History size={16} className="text-brand-strong" aria-hidden="true" />
        Riwayat perubahan
      </h3>
      {actions.length === 0 ? (
        <p className="mt-2 text-sm text-muted">Belum ada riwayat.</p>
      ) : (
        <ol className="mt-3 space-y-3">
          {actions.map((action) => (
            <li key={action.id} className="glass-panel rounded-lg border border-line bg-surface p-3 text-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-semibold">{ACTION_LABEL[action.action_type]}</p>
                <time className="text-[11px] text-muted" dateTime={action.created_at}>
                  {formatDate(action.created_at)}
                </time>
              </div>
              <p className="mt-1 text-xs text-muted">Oleh {action.actor_role}</p>
              {action.note ? <p className="mt-1.5 text-sm">{action.note}</p> : null}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
