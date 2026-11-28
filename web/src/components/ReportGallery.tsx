import { Images, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { ApiError, api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { GalleryPhoto } from "@/lib/types";
import { StatusBadge } from "./StatusBadge";

interface ReportGalleryProps {
  refreshKey: number;
}

function messageFrom(error: unknown): string {
  return error instanceof ApiError ? error.message : "Terjadi kesalahan yang tidak terduga.";
}

function GalleryCard({ photo }: { photo: GalleryPhoto }) {
  const [imageError, setImageError] = useState(false);

  return (
    <article className="glass-panel overflow-hidden rounded-card border border-line bg-surface">
      <div className="relative aspect-[4/3] bg-canvas">
        {imageError ? (
          <div
            role="img"
            aria-label={`Foto laporan ${photo.code} tidak dapat dimuat`}
            className="grid h-full place-items-center text-sm text-muted"
          >
            Foto tidak dapat dimuat
          </div>
        ) : (
          <img
            src={api.photoUrl(photo.photo_url)}
            alt={`${photo.title} — ${photo.location}`}
            loading="lazy"
            decoding="async"
            onError={() => setImageError(true)}
            className="h-full w-full object-cover"
          />
        )}
      </div>
      <div className="p-4">
        <p className="font-mono text-[11px] text-muted">{photo.code} · {photo.category}</p>
        <h3 className="mt-1 font-semibold">{photo.title}</h3>
        <p className="mt-1 text-sm text-muted">{photo.location}</p>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
          <StatusBadge status={photo.status} />
          <time className="text-[11px] text-muted" dateTime={photo.created_at}>
            {formatDate(photo.created_at)}
          </time>
        </div>
      </div>
    </article>
  );
}

export function ReportGallery({ refreshKey }: ReportGalleryProps) {
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setPhotos(await api.gallery());
      setError(null);
    } catch (requestError) {
      setError(messageFrom(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh, refreshKey]);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="gallery-heading" className="text-lg font-bold">Galeri foto laporan</h2>
          <p className="mt-1 text-xs text-muted">Foto yang dilampirkan pada laporan fasilitas publik.</p>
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

      {loading ? (
        <p role="status" className="mt-4 text-sm text-muted">Memuat foto laporan…</p>
      ) : error ? (
        <div role="alert" className="mt-4 rounded-card border border-danger/40 bg-danger-soft p-5 text-sm text-danger">
          <p className="font-bold">Galeri belum dapat dimuat</p>
          <p className="mt-1">{error}</p>
        </div>
      ) : photos.length === 0 ? (
        <div className="glass-panel mt-4 grid justify-items-center rounded-card border border-dashed border-line bg-surface px-6 py-12 text-center">
          <Images size={28} className="text-muted" aria-hidden="true" />
          <p className="mt-3 font-semibold">Belum ada foto laporan</p>
          <p className="mt-1 max-w-md text-sm text-muted">
            Foto akan muncul di sini setelah dilampirkan pada laporan warga.
          </p>
        </div>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {photos.map((photo) => <GalleryCard key={photo.report_id} photo={photo} />)}
        </div>
      )}
    </>
  );
}
