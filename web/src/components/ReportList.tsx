import { AlertTriangle, ArrowUpRight, Inbox, StarOff } from "lucide-react";
import type { Report } from "@/lib/types";
import { StatusBadge } from "./StatusBadge";

interface ReportListProps {
  reports: Report[];
  loading: boolean;
  error: string | null;
  busyId: number | null;
  onOpen: (id: number) => void;
  onPriority: (report: Report) => void;
}

function EmptyState() {
  return (
    <div className="glass-panel grid place-items-center rounded-card border border-dashed border-line bg-surface px-6 py-14 text-center">
      <Inbox size={28} className="text-muted" aria-hidden="true" />
      <p className="mt-3 font-semibold">Tidak ada laporan yang cocok</p>
      <p className="mt-1 text-sm text-muted">Ubah filter atau tambahkan laporan baru.</p>
    </div>
  );
}

export function ReportList({ reports, loading, error, busyId, onOpen, onPriority }: ReportListProps) {
  if (loading) {
    return (
      <div className="grid gap-3" role="status" aria-live="polite">
        <p className="text-sm text-muted">Memuat laporan…</p>
        {[0, 1, 2].map((item) => (
          <div key={item} className="h-24 animate-pulse rounded-card border border-line bg-surface" />
        ))}
      </div>
    );
  }
  if (error) {
    return (
      <div role="alert" className="rounded-card border border-danger/40 bg-danger-soft p-5 text-sm text-danger">
        <p className="font-bold">Gagal memuat laporan</p>
        <p className="mt-1">{error}</p>
      </div>
    );
  }
  if (!reports.length) return <EmptyState />;

  const priorityButton = (report: Report) => {
    const disabled = report.status === "done" || busyId === report.id;
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={() => onPriority(report)}
        aria-label={report.is_priority ? `Hapus prioritas ${report.code}` : `Jadikan prioritas ${report.code}`}
        className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
          report.is_priority
            ? "border-danger/40 bg-danger-soft text-danger hover:border-danger"
            : "border-line bg-surface text-ink hover:border-danger hover:text-danger"
        }`}
      >
        {report.is_priority ? <StarOff size={14} aria-hidden="true" /> : <AlertTriangle size={14} aria-hidden="true" />}
        {report.is_priority ? "Hapus prioritas" : "Prioritas"}
      </button>
    );
  };

  return (
    <>
      <div className="glass-panel hidden overflow-hidden rounded-card border border-line bg-surface lg:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line bg-canvas text-[11px] uppercase tracking-wide text-muted">
            <tr>
              <th scope="col" className="px-4 py-3">Kode</th>
              <th scope="col" className="px-4 py-3">Laporan</th>
              <th scope="col" className="px-4 py-3">Status</th>
              <th scope="col" className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {reports.map((report) => (
              <tr key={report.id} className="align-top transition-colors hover:bg-canvas/70">
                <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-muted">{report.code}</td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => onOpen(report.id)}
                    className="text-left font-semibold underline-offset-4 hover:underline"
                    aria-label={`Lihat detail ${report.title}`}
                  >
                    {report.title}
                  </button>
                  <p className="mt-0.5 text-xs text-muted">{report.location} · {report.category}</p>
                </td>
                <td className="px-4 py-3"><StatusBadge status={report.status} isPriority={report.is_priority} /></td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    {priorityButton(report)}
                    <button
                      type="button"
                      onClick={() => onOpen(report.id)}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-xs font-semibold hover:border-brand hover:text-brand-strong"
                    >
                      Detail <ArrowUpRight size={14} aria-hidden="true" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid gap-3 lg:hidden">
        {reports.map((report) => (
          <article key={report.id} className="glass-panel rounded-card border border-line bg-surface p-4">
            <p className="font-mono text-xs text-muted">{report.code}</p>
            <button
              type="button"
              onClick={() => onOpen(report.id)}
              className="mt-1 block text-left text-base font-semibold underline-offset-4 hover:underline"
            >
              {report.title}
            </button>
            <p className="mt-1 text-xs text-muted">{report.location} · {report.category}</p>
            <div className="mt-3"><StatusBadge status={report.status} isPriority={report.is_priority} /></div>
            <div className="mt-4 flex gap-2">{priorityButton(report)}</div>
          </article>
        ))}
      </div>
    </>
  );
}
