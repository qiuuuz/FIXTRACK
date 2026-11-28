import { AlertTriangle, ClipboardCheck, RotateCcw, StarOff, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { ReportDetail as ReportDetailType, ReportPatchPayload, ReportStatus } from "@/lib/types";
import { STATUS_META } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { ActionHistory } from "./ActionHistory";
import { StatusBadge } from "./StatusBadge";

const NEXT_STATUS: Record<ReportStatus, ReportStatus[]> = {
  reported: ["reviewed", "in_progress", "follow_up"],
  reviewed: ["in_progress", "follow_up"],
  in_progress: ["done", "follow_up", "reviewed"],
  follow_up: ["in_progress", "reviewed", "done"],
  done: ["follow_up"],
};

const STATUS_ICON: Partial<Record<ReportStatus, typeof ClipboardCheck>> = {
  in_progress: ClipboardCheck,
  follow_up: RotateCcw,
  done: ClipboardCheck,
};

interface ReportDetailProps {
  report: ReportDetailType | null;
  open: boolean;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onPatch: (payload: ReportPatchPayload) => void;
}

export function ReportDetail({ report, open, busy, error, onClose, onPatch }: ReportDetailProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const [note, setNote] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      returnFocusRef.current = document.activeElement as HTMLElement | null;
      dialog.showModal();
    }
    if (!open && dialog.open) {
      dialog.close();
      returnFocusRef.current?.focus();
    }
  }, [open]);

  useEffect(() => {
    setNote("");
  }, [report?.id]);

  const needsNote = note.trim().length === 0;

  return (
    <dialog
      ref={dialogRef}
      onKeyDown={(event) => {
        // Keep Escape local to the dialog; the folder underneath also listens
        // on document and would otherwise close and steal the return focus.
        if (event.key === "Escape") event.stopPropagation();
      }}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
      aria-labelledby="report-detail-title"
      className="glass-panel max-h-[90vh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-card border border-line bg-surface p-0 text-ink shadow-2xl backdrop:bg-ink/40"
    >
      {report ? (
        <div className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-mono text-xs text-muted">{report.code} · {report.category}</p>
              <h2 id="report-detail-title" className="mt-1 text-lg font-bold">{report.title}</h2>
              <p className="mt-1 text-sm text-muted">{report.location}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup detail laporan"
              className="grid size-9 shrink-0 place-items-center rounded-lg border border-line hover:border-brand hover:text-brand"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>

          <div className="mt-4"><StatusBadge status={report.status} isPriority={report.is_priority} /></div>
          <p className="mt-4 text-sm leading-relaxed">{report.description}</p>
          <p className="mt-2 text-[11px] text-muted">Dibuat {formatDate(report.created_at)}</p>

          <section className="mt-5" aria-labelledby="action-heading">
            <h3 id="action-heading" className="text-sm font-bold">Tindak lanjut</h3>
            <label htmlFor="detail-note" className="mt-3 block text-xs font-semibold text-muted">
              Catatan tindakan <span className="font-normal">(wajib saat menyelesaikan)</span>
            </label>
            <textarea
              id="detail-note"
              rows={3}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Catat apa yang sudah dilakukan atau hasil pemeriksaan"
              className="mt-1 w-full resize-y rounded-lg border border-line bg-surface px-3 py-2 text-sm placeholder:text-muted/70"
            />
            {error ? <p role="alert" className="mt-2 text-sm text-danger">{error}</p> : null}
            <div className="mt-3 flex flex-wrap gap-2">
              {NEXT_STATUS[report.status].map((status) => {
                const Icon = STATUS_ICON[status];
                const disabled = busy || (status === "done" && needsNote);
                return (
                  <button
                    key={status}
                    type="button"
                    disabled={disabled}
                    onClick={() => onPatch({ status, note: note.trim() || undefined })}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs font-semibold transition-colors hover:border-brand hover:text-brand disabled:opacity-50"
                    title={status === "done" && needsNote ? "Isi catatan tindakan terlebih dahulu" : undefined}
                  >
                    {Icon ? <Icon size={14} aria-hidden="true" /> : null}
                    {STATUS_META[status].label}
                  </button>
                );
              })}
              <button
                type="button"
                disabled={busy || report.status === "done"}
                onClick={() => onPatch({ is_priority: !report.is_priority })}
                className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold disabled:opacity-50 ${
                  report.is_priority
                    ? "border-danger/40 bg-danger-soft text-danger"
                    : "border-line bg-surface hover:border-danger hover:text-danger"
                }`}
              >
                {report.is_priority ? <StarOff size={14} aria-hidden="true" /> : <AlertTriangle size={14} aria-hidden="true" />}
                {report.is_priority ? "Hapus prioritas" : "Jadikan prioritas"}
              </button>
            </div>
          </section>

          <div className="mt-6 border-t border-line pt-5">
            <ActionHistory actions={report.actions} />
          </div>
        </div>
      ) : (
        <div className="p-6">
          <p className="text-sm text-muted">Detail laporan tidak tersedia.</p>
        </div>
      )}
    </dialog>
  );
}
