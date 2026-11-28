import { FilePlus2, LogOut, MapPin, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { ReportForm } from "@/components/ReportForm";
import { StatusBadge } from "@/components/StatusBadge";
import { api, ApiError } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { AuthUser, Report, ReportCreatePayload } from "@/lib/types";

interface UserDashboardProps {
  user: AuthUser;
  onLogout: () => void;
  logoutError: string | null;
}

function messageFrom(error: unknown): string {
  return error instanceof ApiError ? error.message : "Terjadi kesalahan yang tidak terduga.";
}

export function UserDashboard({ user, onLogout, logoutError }: UserDashboardProps) {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const result = await api.reports({ search: "", status: "all", category: "all", priorityOnly: false });
      setReports(result.items);
      setListError(null);
    } catch (error) {
      setListError(messageFrom(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function submitReport(payload: ReportCreatePayload) {
    setSubmitting(true);
    setFormError(null);
    try {
      await api.createReport(payload);
      setFormOpen(false);
      await refresh();
    } catch (error) {
      setFormError(messageFrom(error));
    } finally {
      setSubmitting(false);
    }
  }

  const openCount = reports.filter((report) => report.status !== "done").length;
  const doneCount = reports.filter((report) => report.status === "done").length;

  return (
    <AppShell
      headerSlot={
        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="max-w-40 truncate text-xs font-semibold">{user.full_name}</p>
            <p className="text-[10px] text-muted">Akun {user.full_name}</p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-line px-3 text-xs font-semibold transition hover:border-brand hover:text-brand-strong"
          >
            <LogOut size={15} aria-hidden="true" />
            Keluar
          </button>
        </div>
      }
    >
      {logoutError ? <p role="alert" className="mb-4 rounded-lg bg-danger-soft p-3 text-sm text-danger">{logoutError}</p> : null}
      <section aria-labelledby="user-dashboard-heading">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand-strong">Portal Laporan Rakyat</p>
            <h1 id="user-dashboard-heading" className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              Halo, {user.full_name}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
              Buat laporan baru dan pantau tindak lanjut fasilitas publik yang Anda laporkan.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setFormOpen(true)}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand px-4 text-sm font-semibold text-ink transition hover:brightness-95"
          >
            <FilePlus2 size={17} aria-hidden="true" />
            Laporan baru
          </button>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:max-w-lg">
          <article className="glass-panel rounded-card border border-line p-4">
            <p className="text-xs font-semibold text-muted">Laporan saya</p>
            <p className="mt-2 text-3xl font-bold tabular-nums">{reports.length}</p>
          </article>
          <article className="glass-panel rounded-card border border-line p-4">
            <p className="text-xs font-semibold text-muted">Masih ditangani</p>
            <p className="mt-2 text-3xl font-bold tabular-nums">{openCount}</p>
            <p className="mt-1 text-[11px] text-muted">{doneCount} selesai</p>
          </article>
        </div>
      </section>

      <section aria-labelledby="my-reports-heading" className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="my-reports-heading" className="text-lg font-bold">Laporan saya</h2>
            <p className="mt-1 text-xs text-muted">Daftar ini hanya menampilkan laporan dari akun Anda.</p>
          </div>
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={loading}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-line px-3 text-xs font-semibold hover:border-brand disabled:opacity-50"
          >
            <RefreshCw size={14} aria-hidden="true" />
            Muat ulang
          </button>
        </div>

        {listError ? <p role="alert" className="mt-4 rounded-lg bg-danger-soft p-3 text-sm text-danger">{listError}</p> : null}
        {loading ? <p role="status" className="mt-4 text-sm text-muted">Memuat laporan…</p> : null}
        {!loading && !listError && reports.length === 0 ? (
          <div className="glass-panel mt-4 rounded-2xl border border-line p-8 text-center">
            <span className="mx-auto grid size-11 place-items-center rounded-xl bg-brand-soft text-brand-strong">
              <FilePlus2 size={20} aria-hidden="true" />
            </span>
            <h3 className="mt-3 font-bold">Belum ada laporan</h3>
            <p className="mt-1 text-sm text-muted">Laporan fasilitas publik yang Anda kirim akan tampil di sini.</p>
            <button type="button" onClick={() => setFormOpen(true)} className="mt-4 min-h-10 rounded-lg bg-brand px-4 text-sm font-semibold text-ink hover:brightness-95">
              Buat laporan pertama
            </button>
          </div>
        ) : null}
        <div className="mt-4 grid gap-3 lg:grid-cols-2">
          {reports.map((report) => (
            <article key={report.id} className="glass-panel rounded-card border border-line p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-mono text-[11px] text-muted">{report.code} · {report.category}</p>
                  <h3 className="mt-1 text-base font-bold">{report.title}</h3>
                </div>
                <StatusBadge status={report.status} isPriority={report.is_priority} />
              </div>
              <p className="mt-3 flex items-start gap-2 text-xs text-muted">
                <MapPin size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
                {report.location}
              </p>
              <p className="mt-3 text-sm leading-relaxed">{report.description}</p>
              <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-line pt-3">
                <p className="text-[11px] text-muted">Dikirim {formatDate(report.created_at)}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <ReportForm
        open={formOpen}
        submitting={submitting}
        error={formError}
        onClose={() => {
          setFormOpen(false);
          setFormError(null);
        }}
        onSubmit={(payload) => void submitReport(payload)}
      />
    </AppShell>
  );
}
