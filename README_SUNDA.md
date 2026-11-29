# FIXTRACK — Portal Fasilitas Umum (PROYÉK HACKATHON)

FIXTRACK nyaéta portal pikeun ngalaporkeun fasilitas umum: **warga ngirim laporan → petugas pamaréntah mariksa jeung nangtukeun prioritas → status jeung tindak lanjutna bisa dipantau.**

Antarbeungeutna ngagunakeun aksén oranyeu (`#F26D38`) jeung desain kaca. Basis data dimimitian tanpa laporan conto; laporan ngan dijieun ku pamaké.

## Struktur Proyék

```text
FIXTRACKS-DEV/
├── backend/                 FastAPI + Pydantic + SQLAlchemy + SQLite
│   ├── app/main.py          REST API, auténtikasi, jeung aturan aksés
│   ├── app/create_admin.py  CLI pikeun nyieun akun admin
│   ├── app/services/device.py   DeviceService, MockDeviceService, BridgeDeviceService
│   ├── app/app_lab_main.py  Entry point Arduino App Lab pikeun UNO Q
│   └── data/fixtrack.db     Basis data SQLite (dijieun otomatis, teu diasupkeun kana commit)
├── web/                     React + TypeScript + Vite + Tailwind CSS v4
│   ├── public/robots.txt    Berkas statis pikeun audit SEO
│   ├── src/App.tsx          Homepage, autentikasi, jeung route dashboard warga/admin
│   └── src/components/
│       ├── HomePage, AuthPage, UserDashboard, AdminDashboard
│       ├── RoadScene, SpecularButton (scrollytelling homepage)
│       ├── GradientASCII (latar autentikasi jeung dashboard)
│       ├── AppShell, GlassSurface, SummaryCards, ReportFilters, ReportList,
│       │   StatusBadge, ReportForm, ReportGallery, ReportDetail, ActionHistory, Toast
│       └── ui/              Komponén 21st.dev anu diadaptasi sacara lokal:
│                            glass-folder-cards.tsx, contribution-skyline.tsx,
│                            liquid-glass-tab-bar.tsx
├── arduino/
│   └── priority_indicator.ino   Sketch MCU: LED beureum/héjo ngaliwatan Bridge RPC
└── design-system/fixtrack/MASTER.md   Rujukan token visual
```

## Ngajalankeun sacara Lokal

### Cara gancang dina Windows

Ti diréktori utama proyék, jalankeun:

```powershell
.\run-local.bat
```

Skrip ieu masang dependency anu can aya, ngajalankeun backend dina port `8000`, frontend dina port `5173`, tuluy muka browser. Pencét `Ctrl+C` dina jandéla PowerShell pikeun ngeureunkeun prosésna.

### Setup sacara manual

Sarat:

- Node.js versi 20.19 atawa leuwih anyar
- Python versi 3.11 atawa leuwih anyar
- Python 3.12 disarankeun

Python 3.15 bisa waé gagal ku `link.exe` nalika nyieun virtual environment dina Windows.

**Terminal 1 — backend**

```powershell
cd D:\Project-Learn\FIXTRACKS-DEV
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r backend\requirements.txt
uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port 8000
```

**Terminal 2 — frontend**

```powershell
cd D:\Project-Learn\FIXTRACKS-DEV\web
npm install
npm run dev
```

Buka alamat anu dipintonkeun dina terminal Vite. Biasana `http://localhost:5173`; lamun port éta keur dipaké ku prosés séjén, Vite bakal otomatis ngagunakeun port séjén, contona `5174`.

Vite ngalihkeun pamundut `/api` ka `http://127.0.0.1:8000`. Pikeun muka aplikasi tina alat séjén dina jaringan anu sarua, jalankeun:

```powershell
npm run dev -- --host
```

Saterusna buka `http://IP-LAPTOP:<port-vite>`. Backend ngadéngékeun koneksi dina `0.0.0.0:8000`.

## Build Frontend pikeun Produksi

```powershell
npm run build
npm run preview
```

## Akun jeung Auténtikasi

- Warga bisa ngadaptar ngaliwatan `/register` maké alamat email jeung kecap akses sahenteuna 12 karakter.
- Akun admin pamaréntah teu bisa didaptarkeun tina web. Jieun akun tina shell anu dipercaya:

  ```powershell
  cd D:\Project-Learn\FIXTRACKS-DEV\backend
  python -m app.create_admin
  ```

- Asup ngaliwatan `/login`. Pamaké bakal dialihkeun ka dashboard luyu jeung kalungguhanana.
- Sési ngagunakeun cookie `HttpOnly` sarta kadaluwarsa sanggeus 12 jam.
- Warga ngan bisa maca laporan milikna sorangan. Admin bisa muka antrean laporan sarta ngarobah status atawa prioritasna.
- Pamundut anu ngarobah data merlukeun header `X-CSRF-Token` tina réspon login atawa pendaptaran. Origin web kudu diasupkeun kana `FIXTRACK_CORS_ORIGINS`.
- Pikeun deployment HTTPS, setel `FIXTRACK_ENV=production` sangkan cookie sési ngagunakeun atribut `Secure`, sarta pariksa deui konfigurasi origin CORS.
- Verifikasi email, pamulihan kecap akses, jeung pangwatesan frékuénsi login can sadia.
- Aplikasi ieu can ditaksir pikeun patuh kana sarat atawa deployment produksi pamaréntah.

## Konfigurasi Opsional

| Variabel | Default | Kagunaan |
|---|---|---|
| `FIXTRACK_DATABASE_URL` | `sqlite:///<root>/backend/data/fixtrack.db` | Lokasi basis data SQLite |
| `FIXTRACK_DEVICE_MODE` | `mock` | Adapter internal pikeun nyingkronkeun indikator prioritas |
| `FIXTRACK_CORS_ORIGINS` | Origin Vite lokal | Daptar origin anu diidinan |
| `FIXTRACK_ENV` | `development` | Setel ka `production` sangkan cookie sési maké `Secure` |
| `FIXTRACK_COOKIE_SECURE` | Nurutan `FIXTRACK_ENV` | Nimpah atribut `Secure` dina cookie sési |
| `FIXTRACK_API_TARGET` | `http://127.0.0.1:8000` | Tujuan proxy Vite lamun backend dijalankeun dina UNO Q |
| `VITE_API_BASE` | Kosong (proxy Vite) | URL dasar API lamun frontend di-host misah |

Nalika backend ngamimitian, laporan conto versi heubeul jeung aksi-aksina dipupus; laporan warga tetep dipiara.

## API

| Métode | Path | Kagunaan |
|---|---|---|
| `GET` | `/api/health` | Mariksa kaayaan server jeung basis data |
| `POST` | `/api/auth/register` | Ngadaptarkeun akun warga |
| `POST` | `/api/auth/login` | Asup jeung nyieun sési |
| `GET` | `/api/auth/me` | Profil sési aktif jeung token CSRF |
| `POST` | `/api/auth/logout` | Mungkas sési aktif |
| `GET` | `/api/reports` | Nyaring ku `search`, `status`, `category`, atawa `priority_only`; admin ningali sakabéh laporan, warga ngan ningali laporan milikna |
| `POST` | `/api/reports` | Warga nyieun laporan multipart kalayan poto opsional |
| `GET` | `/api/reports/{id}` | Rincian jeung riwayat aksi laporan; admin bisa ningali sakabéh laporan, warga ngan laporan milikna |
| `GET` | `/api/gallery` | Galeri poto laporan Jalan & Trotoar (husus admin) |
| `GET` | `/api/reports/{id}/photo` | Poto laporan; ngan admin atawa nu boga laporan anu bisa ngaksés |
| `PATCH` | `/api/reports/{id}/status` | Admin ngarobah status/prioritas sarta nambahkeun catetan |
| `POST` | `/api/reports/{id}/actions` | Admin nambahkeun catetan aksi |

Status anu sah nyaéta `reported`, `reviewed`, `in_progress`, `done`, jeung `follow_up`. Aturan backend mariksa unggal parobahan status. Pikeun ngaréngsékeun laporan, catetan kudu dieusian. Prioritas ditangtukeun jeung dirobah sacara manual ku petugas.

## Komponén Visual jeung Data

Komponén visual aya dina `web/src/components/` sarta henteu nyokot data ti CDN nalika aplikasi keur dijalankeun.

- **Homepage scrollytelling** — Ilustrasi jalan 3D lokal nuturkeun posisi guliran, kalayan CSS fallback pikeun browser anu teu ngarojong WebGL. Tombol ajakan maké éfék specular WebGL2 anu nuturkeun pointer sarta tetep katingali ku CSS fallback. Visual jalan ieu ukur ilustrasi; kaca ngahargaan `prefers-reduced-motion`. Lokasi jeung katerangan laporan diasupkeun sacara manual; GPS can sadia.
- **GradientASCII** — Latar horizon interaktif pikeun kaca autentikasi jeung kaca anu maké `AppShell`. Homepage ngagunakeun ilustrasi jalanna sorangan.
- **GlassSurface** — Panel kaca CSS pikeun ngabingkai eusi `AppShell`, kalayan radius 30 px, backdrop blur, sisi caang, jeung warna téks anu gampang dibaca.
- **Liquid Glass Tab Bar** — Navigasi Ringkesan/Laporan/Galeri dina dashboard pamaréntah. Lensa kaca jeung animasi spring aslina dipiara, tapi panggung 1920×1080 disaluyukeun jadi 360×80. Rojongan interaksi ngawengku klik, Tab, ArrowLeft/ArrowRight, Home, End, `aria-selected`, jeung `aria-controls`.
- **Glass Folder Cards** — Tilu folder pikeun laporan anu can ditangani, laporan prioritas, jeung laporan réngsé. Eusina dicokot tina data laporan anu keur disaring; `art="none"` hartina henteu mintonkeun gambar. Pencét atawa paké Enter/Space pikeun muka folder, tuluy pilih lembar pikeun muka rincian laporan. Lamun can aya laporan, bakal dipintonkeun kaayaan kosong.
- **Contribution Skyline** — Aktivitas laporan dumasar kana `created_at`. Data kudu disadiakeun ku nu ngagunakeun komponén; komponén ieu henteu nyieun aktivitas sorangan. Lamun daptar laporan kosong, dashboard mintonkeun kaayaan kosong, lain grafik jieunan.
- **Galeri laporan** — Warga bisa ngalampirkeun hiji poto JPEG, PNG, atawa WebP nepi ka 5 MB nalika nyieun laporan. Berkas disimpen sacara lokal dina `backend/data/report-photos/`. Galeri admin ngan mintonkeun poto kategori Jalan & Trotoar sarta tetep kosong nepi ka aya poto laporan nyata. Cadangan basis data kudu dibarengan ku cadangan diréktori poto.

Warna visual, tipografi, jeung aturan aksésibilitas dijelaskeun dina `design-system/fixtrack/MASTER.md`. Token Tailwind aya dina `web/src/index.css`.

## Integrasi Arduino UNO Q (Can Diuji dina Hardware)

Alur data: Browser → FastAPI → DeviceService → Bridge RPC → sketch MCU → LED onboard.

1. Sambungkeun UNO Q ka laptop, tuluy buka Arduino App Lab jeung turutan pituduh setup resmi: https://docs.arduino.cc/tutorials/uno-q/user-manual
2. Jieun aplikasi App Lab anyar. Salin `arduino/priority_indicator.ino` kana bagian **Sketch**.
3. Salin `backend/` kana bagian aplikasi Python, tuluy jalankeun `python -m app.app_lab_main` tina diréktori Python éta — atawa saluyukeun sangkan aplikasi App Lab ngajalankeun modul éta. Entry point ieu ngamimitian Uvicorn dina daemon thread sarta ngajalankeun `App.run(user_loop=...)`, sangkan loop Bridge henteu ngahalangan web server.
4. Sambungkeun UNO Q jeung laptop kana jaringan lokal anu sarua. Jaringan tamu bisa waé ngahalangan komunikasi antaralat.
5. Pilarian alamat IP board tina terminal Linux UNO Q ku `hostname -I`, tuluy buka `http://UNO-Q-IP:8000` pikeun API, atawa jalankeun Vite dina laptop maké `FIXTRACK_API_TARGET=http://UNO-Q-IP:8000 npm run dev`.
6. Pencét **Prioritas** dina salah sahiji laporan. LED onboard kuduna hurung beureum. Lamun euweuh deui prioritas anu aktip atawa sakabéhna geus réngsé, LED bakal héjo. Pariksa langsung dina board saméméh nyebutkeun integrasina geus jalan.

Catetan penting:

- Ulah nyambungkeun browser langsung ka port serial internal UNO Q. Arduino Router anu ngatur éta; Bridge RPC nyaéta jalur anu dimaksud.
- Status alat teu dipintonkeun dina antarbeungeut. Sinkronisasi indikator ngagunakeun adapter internal jeung can diverifikasi dina hardware fisik.
- LED matrix kaasup tujuan tambahan sarta can kaasup dina ieu proyék.
- GPS, peta, obrolan, AI, jeung integrasi email can sadia. Auténtikasi geus aya, tapi aplikasi can ditaksir pikeun deployment produksi pamaréntah.

## Alur Pamakéan

1. Buka homepage tuluy ngadaptar minangka warga ngaliwatan **Buat laporan**.
2. Kirim laporan jeung pantau statusna tina `/dashboard`. Akun warga ngan bisa ningali laporan milikna sorangan. Poto kaayaan bisa dilampirkeun sacara opsional.
3. Jieun akun admin ku CLI anu dipercaya, tuluy asup ngaliwatan `/login`. Admin bakal dialihkeun ka `/admin`.
4. Admin mariksa antrean, muka rincian laporan, nangtukeun prioritas, sarta ngamutahirkeun status dibarengan ku catetan.

## Watesan Ayeuna

- Auténtikasi ngagunakeun sési lokal jeung Argon2. Verifikasi email, pamulihan kecap akses, jeung pangwatesan frékuénsi login can diimplementasikeun.
- Prioritas ditangtukeun sacara manual ku petugas; teu aya skor otomatis pikeun ngurutkeun laporan.
- Mode Bridge Arduino UNO Q jeung integrasi hardware fisik can diverifikasi.
