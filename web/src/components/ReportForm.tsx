import { ImagePlus, Plus, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { CATEGORIES, type ReportCreatePayload } from "@/lib/types";

interface ReportFormProps {
  open: boolean;
  submitting: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (payload: ReportCreatePayload) => void;
}

const EMPTY: ReportCreatePayload = {
  title: "",
  category: CATEGORIES[0],
  location: "",
  description: "",
};

const fieldClass =
  "min-h-10 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm placeholder:text-muted/70";
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function ReportForm({ open, submitting, error, onClose, onSubmit }: ReportFormProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<ReportCreatePayload>(EMPTY);
  const [photoError, setPhotoError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // showModal focuses the first button by default; start on the first field instead.
      dialog.querySelector<HTMLInputElement>("#form-title")?.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    if (open) {
      setForm(EMPTY);
      setPhotoError(null);
      if (photoInputRef.current) photoInputRef.current.value = "";
    }
  }, [open]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (photoError) return;
    onSubmit(form);
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
      aria-labelledby="report-form-title"
      className="glass-panel w-[calc(100%-2rem)] max-w-xl rounded-card border border-line bg-surface p-0 text-ink shadow-2xl backdrop:bg-ink/40"
    >
      <form onSubmit={submit} className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="report-form-title" className="text-lg font-bold">Laporan baru</h2>
            <p className="mt-1 text-xs text-muted">Jelaskan lokasi dan kondisi kerusakan dengan jelas.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup formulir"
            className="grid size-9 place-items-center rounded-lg border border-line hover:border-brand hover:text-brand-strong"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="form-title" className="mb-1 block text-xs font-semibold">Judul laporan</label>
            <input
              id="form-title"
              required
              minLength={4}
              maxLength={200}
              autoFocus
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              placeholder="Contoh: Lampu jalan di Jalan Melati padam"
              className={fieldClass}
            />
          </div>
          <div>
            <label htmlFor="form-category" className="mb-1 block text-xs font-semibold">Kategori</label>
            <select
              id="form-category"
              value={form.category}
              onChange={(event) => setForm({ ...form, category: event.target.value })}
              className={fieldClass}
            >
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="form-location" className="mb-1 block text-xs font-semibold">Lokasi</label>
            <input
              id="form-location"
              required
              minLength={2}
              maxLength={160}
              value={form.location}
              onChange={(event) => setForm({ ...form, location: event.target.value })}
              placeholder="Nama jalan, kelurahan, atau area publik"
              className={fieldClass}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="form-description" className="mb-1 block text-xs font-semibold">Deskripsi</label>
            <textarea
              id="form-description"
              required
              minLength={8}
              maxLength={4000}
              rows={3}
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              placeholder="Jelaskan kondisi dan dampaknya bagi pengguna"
              className={`${fieldClass} resize-y`}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="form-photo" className="mb-1 inline-flex items-center gap-1 text-xs font-semibold">
              <ImagePlus size={14} aria-hidden="true" />
              Foto kondisi (opsional)
            </label>
            <input
              ref={photoInputRef}
              id="form-photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-describedby="form-photo-help"
              onChange={(event) => {
                const photo = event.currentTarget.files?.[0];
                setPhotoError(null);
                if (!photo) {
                  setForm({ ...form, photo: undefined });
                  return;
                }
                if (photo.size > MAX_PHOTO_BYTES) {
                  event.currentTarget.value = "";
                  setForm({ ...form, photo: undefined });
                  setPhotoError("Ukuran foto maksimal 5 MB.");
                  return;
                }
                if (photo.type && !PHOTO_TYPES.includes(photo.type)) {
                  event.currentTarget.value = "";
                  setForm({ ...form, photo: undefined });
                  setPhotoError("Pilih foto berformat JPEG, PNG, atau WebP.");
                  return;
                }
                setForm({ ...form, photo });
              }}
              className={`${fieldClass} file:mr-3 file:rounded-md file:border-0 file:bg-brand-soft file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-brand-strong`}
            />
            <p id="form-photo-help" className="mt-1 text-[11px] text-muted">JPEG, PNG, atau WebP · maksimal 5 MB.</p>
            {form.photo ? <p className="mt-1 truncate text-xs text-muted">Terpilih: {form.photo.name}</p> : null}
          </div>
        </div>

        {photoError ? <p role="alert" className="mt-4 rounded-lg bg-danger-soft p-3 text-sm text-danger">{photoError}</p> : null}
        {error ? (
          <p role="alert" className="mt-4 rounded-lg bg-danger-soft p-3 text-sm text-danger">{error}</p>
        ) : null}

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-10 rounded-lg border border-line px-4 text-sm font-semibold hover:border-brand hover:text-brand-strong"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={submitting || photoError !== null}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-brand px-4 text-sm font-semibold text-ink hover:brightness-95 disabled:opacity-50"
          >
            <Plus size={16} aria-hidden="true" />
            {submitting ? "Menyimpan…" : "Simpan laporan"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
