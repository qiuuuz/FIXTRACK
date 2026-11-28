import { RotateCcw, Search } from "lucide-react";
import { CATEGORIES, STATUS_OPTIONS, type ReportStatus } from "@/lib/types";
import type { ReportFilters as Filters } from "@/lib/api";

interface ReportFiltersProps {
  filters: Filters;
  resultCount: number;
  onChange: (next: Filters) => void;
  onReset: () => void;
}

const controlClass =
  "min-h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink placeholder:text-muted/70";

export function ReportFilters({ filters, resultCount, onChange, onReset }: ReportFiltersProps) {
  return (
    <section aria-label="Filter laporan" className="glass-panel rounded-card border border-line bg-surface p-4">
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(220px,1fr)_160px_170px_auto_auto]">
        <div>
          <label htmlFor="filter-search" className="mb-1 block text-xs font-semibold text-muted">
            Cari laporan
          </label>
          <div className="relative">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              id="filter-search"
              type="search"
              value={filters.search}
              onChange={(event) => onChange({ ...filters, search: event.target.value })}
              placeholder="Judul, lokasi, atau kode"
              className={`${controlClass} pl-9`}
            />
          </div>
        </div>
        <div>
          <label htmlFor="filter-status" className="mb-1 block text-xs font-semibold text-muted">
            Status
          </label>
          <select
            id="filter-status"
            value={filters.status}
            onChange={(event) => onChange({ ...filters, status: event.target.value })}
            className={controlClass}
          >
            <option value="all">Semua status</option>
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="filter-category" className="mb-1 block text-xs font-semibold text-muted">
            Kategori
          </label>
          <select
            id="filter-category"
            value={filters.category}
            onChange={(event) => onChange({ ...filters, category: event.target.value })}
            className={controlClass}
          >
            <option value="all">Semua kategori</option>
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>
        <label className="flex min-h-10 items-center gap-2 self-end text-sm font-medium">
          <input
            type="checkbox"
            checked={filters.priorityOnly}
            onChange={(event) => onChange({ ...filters, priorityOnly: event.target.checked })}
            className="size-4 accent-[var(--color-danger)]"
          />
          Prioritas saja
        </label>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex min-h-10 items-center justify-center gap-1.5 self-end rounded-lg border border-line px-3 text-sm font-semibold transition-colors hover:border-brand hover:text-brand-strong"
        >
          <RotateCcw size={14} aria-hidden="true" />
          Atur ulang
        </button>
      </div>
      <p className="mt-3 text-xs text-muted" role="status">
        Menampilkan <strong className="text-ink tabular-nums">{resultCount}</strong> laporan
      </p>
      <span className="sr-only">Filter status aktif: {filters.status as ReportStatus}</span>
    </section>
  );
}
