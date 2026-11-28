import { LogOut, Plus } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, ApiError, type ReportFilters as Filters } from "@/lib/api";
import type { Report, ReportCreatePayload, ReportDetail as ReportDetailType, ReportPatchPayload } from "@/lib/types";
import { AppShell } from "@/components/AppShell";
import { ReportDetail } from "@/components/ReportDetail";
import { ReportFilters } from "@/components/ReportFilters";
import { ReportForm } from "@/components/ReportForm";
import { ReportGallery } from "@/components/ReportGallery";
import { ReportList } from "@/components/ReportList";
import { SummaryCards } from "@/components/SummaryCards";
import { Toast, type ToastMessage } from "@/components/Toast";
import ContributionSkyline, { type ContributionDay } from "@/components/ui/contribution-skyline";
import { LiquidGlassTabBar } from "@/components/ui/liquid-glass-tab-bar";
import type { AuthUser } from "@/lib/types";

const INITIAL_FILTERS: Filters = { search: "", status: "all", category: "all", priorityOnly: false };

function messageFrom(error: unknown): string {
  return error instanceof ApiError ? error.message : "Terjadi kesalahan yang tidak terduga.";
}

interface AdminDashboardProps {
  user: AuthUser;
  onLogout: () => void;
  logoutError: string | null;
}

export function AdminDashboard({ user, onLogout, logoutError }: AdminDashboardProps) {
  const [reports, setReports] = useState<Report[]>([]);
  const [summaryReports, setSummaryReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [filters, setFilters] = useState<Filters>(INITIAL_FILTERS);
  const [galleryRefreshKey, setGalleryRefreshKey] = useState(0);

  const [busyId, setBusyId] = useState<number | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<ReportDetailType | null>(null);
  const [detailBusy, setDetailBusy] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimer = useRef<number | null>(null);
  const detailOpenerRef = useRef<HTMLElement | null>(null);

  const activity = useMemo<ContributionDay[]>(() => {
    const byDay = new Map<string, number>();
    for (const report of summaryReports) {
      const day = report.created_at.slice(0, 10);
      byDay.set(day, (byDay.get(day) ?? 0) + 1);
    }
    return Array.from(byDay, ([date, count]) => ({ date, count }));
  }, [summaryReports]);

  function notify(kind: ToastMessage["kind"], text: string) {
    setToast({ kind, text });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 4000);
  }

  useEffect(() => () => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
  }, []);

  async function refreshReports() {
    setLoading(true);
    try {
      const data = await api.reports(filters);
      setReports(data.items);
      setListError(null);
    } catch (error) {
      setListError(messageFrom(error));
    } finally {
      setLoading(false);
    }
  }

  const refreshSummary = useCallback(async () => {
    setSummaryLoading(true);
    try {
      const data = await api.reports(INITIAL_FILTERS);
      setSummaryReports(data.items);
      setSummaryError(null);
    } catch (error) {
      setSummaryError(messageFrom(error));
    } finally {
      setSummaryLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshReports();
    // Re-run only when the filter values change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.search, filters.status, filters.category, filters.priorityOnly]);

  useEffect(() => {
    void refreshSummary();
  }, [refreshSummary]);

  async function handleOpen(id: number) {
    try {
      detailOpenerRef.current = document.activeElement as HTMLElement | null;
      setSelectedId(id);
      setDetail(null);
      setDetailError(null);
      setDetail(await api.report(id));
    } catch (error) {
      setSelectedId(null);
      notify("error", messageFrom(error));
    }
  }

  async function handlePriority(report: Report) {
    setBusyId(report.id);
    try {
      const updated = await api.patchReport(report.id, { is_priority: !report.is_priority });
      if (selectedId === report.id) setDetail(updated);
      setGalleryRefreshKey((key) => key + 1);
      await Promise.all([refreshReports(), refreshSummary()]);
      notify("success", updated.is_priority ? "Laporan ditandai prioritas." : "Prioritas dicabut.");
    } catch (error) {
      notify("error", messageFrom(error));
    } finally {
      setBusyId(null);
    }
  }

  async function handlePatch(payload: ReportPatchPayload) {
    if (selectedId === null) return;
    setDetailBusy(true);
    setDetailError(null);
    try {
      const updated = await api.patchReport(selectedId, payload);
      setDetail(updated);
      setGalleryRefreshKey((key) => key + 1);
      await Promise.all([refreshReports(), refreshSummary()]);
      notify("success", "Perubahan status tersimpan dan tercatat di riwayat.");
    } catch (error) {
      setDetailError(messageFrom(error));
      notify("error", messageFrom(error));
    } finally {
      setDetailBusy(false);
    }
  }

  async function handleCreate(payload: ReportCreatePayload) {
    setSubmitting(true);
    setFormError(null);
    try {
      const created = await api.createReport(payload);
      setFormOpen(false);
      setGalleryRefreshKey((key) => key + 1);
      await Promise.all([refreshReports(), refreshSummary()]);
      notify("success", `Laporan ${created.code} berhasil dibuat.`);
    } catch (error) {
      setFormError(messageFrom(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell
      headerSlot={
        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="max-w-40 truncate text-xs font-semibold">{user.full_name}</p>
            <p className="text-[10px] text-muted">Admin pemerintah</p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-line bg-white/45 px-3 text-xs font-semibold shadow-sm transition hover:border-brand hover:bg-white/75 hover:text-brand-strong"
          >
            <LogOut size={15} aria-hidden="true" />
            Keluar
          </button>
        </div>
      }
      navSlot={
        <LiquidGlassTabBar
          labels={["Ringkasan", "Laporan", "Galeri"]}
          controls={["ringkasan", "laporan", "galeri"]}
          ariaLabel="Navigasi dashboard pemerintah"
        />
      }
    >
      {logoutError ? <p role="alert" className="mb-4 rounded-lg bg-danger-soft p-3 text-sm text-danger">{logoutError}</p> : null}
      <section id="ringkasan" aria-labelledby="ringkasan-heading" tabIndex={-1} className="scroll-mt-6 outline-none">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand-strong">Dari laporan ke verifikasi</p>
          <h1 id="ringkasan-heading" className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Pusat penanganan fasilitas</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Tinjau kondisi, tetapkan prioritas secara manual, lalu pantau tindak lanjut hingga selesai.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFormOpen(true)}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand px-4 text-sm font-semibold text-ink transition hover:brightness-95"
        >
          <Plus size={17} aria-hidden="true" />
          Laporan baru
        </button>
      </div>

        <div className="mt-6">
          <SummaryCards reports={summaryReports} />
        </div>

        <section className="mt-8" aria-labelledby="activity-heading">
          <div>
            <h2 id="activity-heading" className="text-lg font-bold">Aktivitas laporan</h2>
            <p className="mt-1 text-xs text-muted">Jumlah laporan yang dibuat per tanggal.</p>
          </div>
          {summaryLoading ? (
            <p role="status" className="mt-4 text-sm text-muted">Memuat ringkasan…</p>
          ) : summaryError ? (
            <p role="alert" className="mt-4 rounded-lg bg-danger-soft p-3 text-sm text-danger">
              Aktivitas laporan belum dapat dimuat: {summaryError}
            </p>
          ) : activity.length === 0 ? (
            <div className="glass-panel mt-4 rounded-card border border-dashed border-line bg-surface px-6 py-10 text-center">
              <p className="font-semibold">Belum ada aktivitas</p>
              <p className="mt-1 text-sm text-muted">Grafik akan tampil setelah laporan tersedia.</p>
            </div>
          ) : (
            <ContributionSkyline
              data={activity}
              title="Laporan dibuat per hari"
              unit="laporan"
              unitPlural="laporan"
              palette={["#ffe2d3", "#ffb38c", "#f26d38", "#a53c14"]}
              showStats={false}
              weekStart={1}
              locale="id-ID"
              footer="Berdasarkan waktu laporan dibuat."
              className="mt-4"
            />
          )}
        </section>
      </section>

      <section id="laporan" aria-labelledby="laporan-heading" tabIndex={-1} className="mt-8 scroll-mt-6 space-y-4 outline-none">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="laporan-heading" className="text-lg font-bold">Seluruh laporan</h2>
            <p className="mt-1 text-xs text-muted">Tinjau, filter, dan tindak lanjuti laporan fasilitas publik.</p>
          </div>
        </div>

        <ReportFilters
          filters={filters}
          resultCount={reports.length}
          onChange={setFilters}
          onReset={() => setFilters(INITIAL_FILTERS)}
        />
        <ReportList
          reports={reports}
          loading={loading}
          error={listError}
          busyId={busyId}
          onOpen={(id) => void handleOpen(id)}
          onPriority={(report) => void handlePriority(report)}
        />
      </section>

      <section id="galeri" aria-labelledby="gallery-heading" tabIndex={-1} className="mt-8 scroll-mt-6 outline-none">
        <ReportGallery refreshKey={galleryRefreshKey} />
      </section>

      <ReportForm
        open={formOpen}
        submitting={submitting}
        error={formError}
        onClose={() => {
          setFormOpen(false);
          setFormError(null);
        }}
        onSubmit={(payload) => void handleCreate(payload)}
      />
      <ReportDetail
        report={detail}
        open={selectedId !== null && detail !== null}
        busy={detailBusy}
        error={detailError}
        onClose={() => {
          setSelectedId(null);
          setDetail(null);
          setDetailError(null);
          window.setTimeout(() => detailOpenerRef.current?.focus(), 0);
        }}
        onPatch={(payload) => void handlePatch(payload)}
      />
      <Toast message={toast} />
    </AppShell>
  );
}
