import { lazy, Suspense } from "react";
import { ArrowDown } from "lucide-react";
import SpecularButton from "./SpecularButton";
import "./road-story.css";

const RoadScene = lazy(() =>
  import("@/components/RoadScene").then((module) => ({ default: module.RoadScene })),
);

const PRIMARY_BUTTON = {
  radius: 16,
  tint: "#f97316",
  tintOpacity: 1,
  textColor: "#18181b",
  lineColor: "#ffffff",
  baseColor: "#ffffff",
  intensity: 1.7,
  idleIntensity: 0.75,
  shineSize: 10,
  shineFade: 77,
  thickness: 2.6,
  glow: 1,
  followMouse: true,
  proximity: 280,
};

const SECONDARY_BUTTON = {
  ...PRIMARY_BUTTON,
  tint: "#ffffff",
  lineColor: "#ff9a57",
};

const REPORT_STEPS = [
  {
    title: "Jelaskan kerusakannya",
    detail: "Tulis judul, kategori, dan kondisi yang terlihat.",
  },
  {
    title: "Cantumkan lokasi",
    detail: "Masukkan nama jalan, kelurahan, atau area fasilitas.",
  },
  {
    title: "Pantau nomor tiket",
    detail: "Laporan tercatat dan dapat dipantau dari akun warga.",
  },
];

const REPORT_STATUSES = [
  { title: "Dilaporkan", detail: "Laporan warga masuk ke antrean." },
  { title: "Ditinjau", detail: "Petugas memeriksa informasi laporan." },
  { title: "Ditangani", detail: "Tindak lanjut sedang dilakukan." },
  { title: "Perlu tindak lanjut", detail: "Petugas dapat memperbarui langkah berikutnya." },
  { title: "Selesai", detail: "Status akhir tercatat pada tiket." },
];

export function HomePage() {
  return (
    <div className="road-story">
      <Suspense
        fallback={
          <div className="road-scene" aria-hidden="true">
            <div className="road-scene__fallback">
              <div className="road-scene__fallback-road" />
            </div>
          </div>
        }
      >
        <RoadScene />
      </Suspense>

      <header className="road-story__nav">
        <a className="road-story__brand" href="#top" aria-label="FIXTRACK, kembali ke atas">
          <svg viewBox="0 0 14 26" aria-hidden="true">
            <rect x="4" width="6" height="7" fill="#ff9a57" />
            <rect x="4" y="9.5" width="6" height="7" fill="#ff9a57" />
            <rect x="4" y="19" width="6" height="7" fill="#ff9a57" />
          </svg>
          FIXTRACK
        </a>
        <nav className="road-story__links" aria-label="Navigasi halaman">
          <a href="#masalah">Masalah</a>
          <a href="#lapor">Cara lapor</a>
          <a href="#pelacakan">Pelacakan</a>
        </nav>
        <div className="road-story__account">
          <a className="road-story__login" href="/login">Masuk</a>
          <SpecularButton {...PRIMARY_BUTTON} href="/register" size="sm">
            <span className="road-story__cta-long">Lapor jalan rusak</span>
            <span className="road-story__cta-short">Lapor</span>
          </SpecularButton>
        </div>
      </header>

      <main className="road-story__main">
        <section className="road-story__section" id="top" aria-labelledby="home-title">
          <div className="road-story__card road-story__card--hero">
            <p className="road-story__eyebrow">FIXTRACK · PELAPORAN FASILITAS PUBLIK</p>
            <h1 className="road-story__title" id="home-title">
              <span className="road-story__title-line"><span>Jalan rusak,</span></span>
              <span className="road-story__title-line"><span>dilacak sampai</span></span>
              <span className="road-story__title-line"><span>beres.</span></span>
            </h1>
            <p className="road-story__lead">
              Dari laporan warga menjadi tiket yang bisa dipantau—mulai dari lubang pertama sampai tindak lanjutnya.
            </p>
            <div className="road-story__cta-row">
              <SpecularButton {...PRIMARY_BUTTON} href="/register" size="lg">
                Lapor jalan rusak
              </SpecularButton>
              <SpecularButton {...SECONDARY_BUTTON} href="#lapor" size="lg">
                Lihat cara kerjanya
              </SpecularButton>
            </div>
            <p className="road-story__hint">
              <ArrowDown size={16} aria-hidden="true" />
              Gulir untuk menyusuri alur laporan
            </p>
          </div>
        </section>

        <section className="road-story__section road-story__section--right" id="masalah" aria-labelledby="problem-title">
          <article className="road-story__card">
            <p className="road-story__eyebrow">01 · MASALAH</p>
            <h2 className="road-story__heading" id="problem-title">
              Satu laporan, lalu tenggelam di antara pesan.
            </h2>
            <p>
              Kerusakan jalan sering dilaporkan lewat grup chat atau komentar. Tanpa nomor tiket, lokasi bisa kurang
              jelas dan warga sulit mengetahui apakah laporan sudah ditindaklanjuti.
            </p>
            <p>
              FIXTRACK memberi laporan sebuah tempat dan status—agar temuan tidak berhenti sebagai pesan yang lewat.
            </p>
          </article>
        </section>

        <section className="road-story__section" id="lapor" aria-labelledby="report-title">
          <article className="road-story__card">
            <p className="road-story__eyebrow">02 · CARA LAPOR</p>
            <h2 className="road-story__heading" id="report-title">Buat laporan dalam tiga langkah.</h2>
            <ol className="road-story__steps">
              {REPORT_STEPS.map((step) => (
                <li key={step.title}>
                  <strong>{step.title}</strong>
                  <span>{step.detail}</span>
                </li>
              ))}
            </ol>
            <p className="road-story__fineprint">
              Untuk saat ini, lokasi dan keterangan diisi manual. Jangan sertakan data pribadi sensitif pada deskripsi.
            </p>
          </article>
        </section>

        <section className="road-story__section road-story__section--right" id="pelacakan" aria-labelledby="tracking-title">
          <article className="road-story__card">
            <p className="road-story__eyebrow">03 · PELACAKAN</p>
            <h2 className="road-story__heading" id="tracking-title">Pantau tiket sampai tuntas.</h2>
            <p className="road-story__lead">Warga dan petugas mengikuti status laporan yang sama.</p>
            <ol className="road-story__timeline">
              {REPORT_STATUSES.map((status) => (
                <li key={status.title}>
                  <strong>{status.title}</strong>
                  <span>{status.detail}</span>
                </li>
              ))}
            </ol>
          </article>
        </section>

        <section className="road-story__section" id="tindak-lanjut" aria-labelledby="followup-title">
          <article className="road-story__card">
            <p className="road-story__eyebrow">04 · TINDAK LANJUT</p>
            <h2 className="road-story__heading" id="followup-title">Kerusakan terlihat. Perkembangan tercatat.</h2>
            <p>
              Petugas pemerintah meninjau laporan, menetapkan prioritas, dan memperbarui status. Warga memantau
              perkembangan laporan melalui akun masing-masing.
            </p>
          </article>
        </section>

        <section className="road-story__section road-story__section--right" id="mulai" aria-labelledby="start-title">
          <article className="road-story__card">
            <p className="road-story__eyebrow">FIXTRACK · WARGA + PEMERINTAH</p>
            <h2 className="road-story__heading" id="start-title">Satu kerusakan. Satu tiket.</h2>
            <p>Mulai dari jalan di sekitar Anda. Buat laporan, simpan nomornya, lalu pantau statusnya.</p>
            <div className="road-story__cta-row">
              <SpecularButton {...PRIMARY_BUTTON} href="/register" size="lg">
                Buat laporan pertama
              </SpecularButton>
              <SpecularButton {...SECONDARY_BUTTON} href="/login" size="lg">
                Sudah punya akun? Masuk
              </SpecularButton>
            </div>
            <p className="road-story__fineprint">FIXTRACK · Visual 3D merupakan ilustrasi, bukan dokumentasi kondisi jalan.</p>
          </article>
        </section>
      </main>
    </div>
  );
}
