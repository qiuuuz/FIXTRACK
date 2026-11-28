# FIXTRACK — Portal fasilitas publik

Portal layanan fasilitas publik: **warga membuat laporan → petugas pemerintah meninjau dan menetapkan prioritas → status serta tindak lanjut dapat dipantau.**

Versi ini memakai aksen oranye **`#F26D38`** dan antarmuka glass. Database dimulai tanpa laporan bawaan; laporan hanya berasal dari pengguna.

## Struktur

```
FIXTRACKS-DEV/
├── backend/                 FastAPI + Pydantic + SQLAlchemy + SQLite
│   ├── app/main.py          REST API, autentikasi dan aturan akses
│   ├── app/create_admin.py  CLI provisioning akun admin
│   ├── app/services/device.py   DeviceService, MockDeviceService, BridgeDeviceService
│   ├── app/app_lab_main.py  Entry point untuk Arduino App Lab di UNO Q
│   └── data/fixtrack.db     SQLite (dibuat otomatis, tidak di-commit)
├── web/                     React + TypeScript + Vite + Tailwind CSS v4
│   ├── public/robots.txt    File statis untuk audit SEO
│   ├── src/App.tsx          Route homepage, auth, dashboard warga/admin
│   └── src/components/
│       ├── HomePage, AuthPage, UserDashboard, AdminDashboard
│       ├── RoadScene, SpecularButton (homepage scrollytelling)
│       ├── GradientASCII (auth and dashboard background)
│       ├── AppShell, GlassSurface, SummaryCards, ReportFilters, ReportList,
│       │   StatusBadge, ReportForm, ReportGallery, ReportDetail, ActionHistory, Toast
│       └── ui/              Komponen 21st.dev yang diadaptasi lokal:
│                            glass-folder-cards.tsx, contribution-skyline.tsx,
│                            liquid-glass-tab-bar.tsx
├── arduino/
│   └── priority_indicator.ino   Sketch MCU: LED merah/hijau via Bridge RPC
└── design-system/fixtrack/MASTER.md   Token visual (ui-ux-pro-max)
```

## Menjalankan web lokal

Dari folder root proyek, frontend dapat dijalankan dengan:

```powershell
npm run dev
```

Backend tetap dijalankan terpisah:

```powershell
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port 8000
```

Cara cepat di Windows:

```powershell
.\run-local.bat
```

Skrip tersebut memasang dependency jika perlu, menjalankan backend pada port `8000`,
frontend pada port `5173`, lalu membuka browser. Tekan `Ctrl+C` di jendela PowerShell
untuk menghentikan proses.

Butuh Node.js 20.19+ dan Python 3.11+. Python 3.12 direkomendasikan; Python 3.15 dapat gagal pada `link.exe` saat membuat virtualenv di Windows.

```powershell
# Terminal 1 — backend
cd D:\Project-Learn\FIXTRACKS-DEV
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r backend\requirements.txt
uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port 8000

# Terminal 2 — frontend
cd D:\Project-Learn\FIXTRACKS-DEV\web
npm install
npm run dev
```

Buka alamat yang tercetak di terminal Vite. Biasanya `http://localhost:5173`; jika port itu dipakai proses lain, Vite otomatis memakai `5174`. Vite mem-proxy `/api` ke `http://127.0.0.1:8000`. Untuk mengakses dari perangkat lain di jaringan yang sama, jalankan `npm run dev -- --host` dan buka `http://IP-LAPTOP:<port-vite>`; backend sudah listen di `0.0.0.0:8000`.

Build produksi frontend: `npm run build` lalu `npm run preview`.

### Akun dan autentikasi

- Warga dapat mendaftar sendiri melalui `/register` dengan email dan kata sandi minimal 12 karakter.
- Admin pemerintah tidak dapat mendaftar lewat web. Buat akun dari shell tepercaya:

  ```powershell
  cd D:\Project-Learn\FIXTRACKS-DEV\backend
  python -m app.create_admin
  ```

- Masuk lewat `/login`; akun diarahkan ke dashboard sesuai perannya. Sesi memakai cookie `HttpOnly`, token CSRF untuk permintaan perubahan, dan kedaluwarsa setelah 12 jam.
- Warga hanya dapat membaca laporan miliknya. Admin dapat mengakses antrean dan mengubah status/prioritas.
- Permintaan yang mengubah data memakai header `X-CSRF-Token` dari respons login/registrasi; origin web harus tercantum di `FIXTRACK_CORS_ORIGINS`.
- Untuk deployment HTTPS, atur `FIXTRACK_ENV=production` (cookie `Secure` aktif otomatis) dan tinjau konfigurasi origin CORS. Fitur verifikasi email, pemulihan kata sandi, dan pembatasan laju login belum tersedia; aplikasi ini belum dinilai untuk kepatuhan atau deployment pemerintah produksi.

### Konfigurasi opsional

| Variabel | Default | Fungsi |
|---|---|---|
| `FIXTRACK_DATABASE_URL` | `sqlite:///<root>/backend/data/fixtrack.db` | Lokasi database |
| `FIXTRACK_DEVICE_MODE` | `mock` | Adapter internal untuk sinkronisasi indikator prioritas |
| `FIXTRACK_CORS_ORIGINS` | origin Vite lokal | Daftar origin yang diizinkan |
| `FIXTRACK_ENV` | `development` | Gunakan `production` agar cookie sesi memakai `Secure` |
| `FIXTRACK_COOKIE_SECURE` | mengikuti `FIXTRACK_ENV` | Override atribut `Secure` cookie sesi |
| `FIXTRACK_API_TARGET` | `http://127.0.0.1:8000` | Target proxy Vite saat backend di UNO Q |
| `VITE_API_BASE` | kosong (proxy Vite) | Base URL API jika frontend di-host terpisah |

Saat backend dimulai, laporan bawaan versi lama beserta tindakannya dibersihkan; laporan warga tetap dipertahankan.

## API

| Method | Path | Fungsi |
|---|---|---|
| GET | `/api/health` | Kesehatan server dan database |
| POST | `/api/auth/register` | Daftar akun warga |
| POST | `/api/auth/login` | Masuk dan membuat sesi |
| GET | `/api/auth/me` | Profil sesi aktif dan token CSRF |
| POST | `/api/auth/logout` | Mengakhiri sesi aktif |
| GET | `/api/reports` | Filter `search`, `status`, `category`, `priority_only`; admin melihat semua, warga hanya miliknya |
| POST | `/api/reports` | Warga membuat laporan multipart; lampiran foto opsional |
| GET | `/api/reports/{id}` | Detail + riwayat laporan milik warga atau semua laporan untuk admin |
| GET | `/api/gallery` | Galeri foto laporan kategori Jalan & Trotoar (khusus admin) |
| GET | `/api/reports/{id}/photo` | Foto laporan; hanya admin atau pemilik laporan |
| PATCH | `/api/reports/{id}/status` | Admin mengubah status/prioritas + catatan |
| POST | `/api/reports/{id}/actions` | Admin menambah catatan tindakan |

Status: `reported`, `reviewed`, `in_progress`, `done`, `follow_up`. Transisi divalidasi backend; menyelesaikan laporan wajib menyertakan catatan. Prioritas ditetapkan dan diubah secara manual oleh petugas.

## Komponen visual dan data

Komponen visual berada di `web/src/components/` dan tidak mengambil data dari CDN saat runtime.

- **Homepage scrollytelling** — ilustrasi jalan 3D lokal mengikuti posisi scroll, dengan fallback CSS jika WebGL tidak tersedia. CTA memakai efek specular WebGL2 yang mengikuti pointer dan tetap terlihat dengan fallback CSS. Visual jalan bersifat ilustratif; halaman menghormati `prefers-reduced-motion`. Form laporan meminta lokasi dan keterangan secara manual; GPS belum tersedia.
- **GradientASCII** — latar horizon interaktif untuk login, registrasi, dan halaman yang memakai `AppShell`; homepage tetap memakai ilustrasi jalannya sendiri.
- **GlassSurface** — panel CSS glass tanpa SVG untuk membingkai konten `AppShell`; radius 30px, blur latar, rim terang, dan warna teks ink untuk keterbacaan.
- **Liquid Glass Tab Bar** — satu navigasi Ringkasan/Laporan/Galeri pada dashboard pemerintah. Lensa kaca dan spring aslinya dipertahankan, tetapi panggung 1920×1080 dikompaksi menjadi 360×80. Mendukung klik, Tab, ArrowLeft/ArrowRight, Home, End, `aria-selected`, dan `aria-controls`.
- **Glass Folder Cards** — tiga folder untuk laporan belum ditangani, prioritas, dan selesai. Isi berasal dari data laporan yang sedang difilter; `art="none"` berarti tidak ada gambar. Klik/Enter/Space membuka folder, lalu memilih lembar membuka detail laporan. Saat belum ada laporan, tampilkan petunjuk kosong.
- **Contribution Skyline** — aktivitas laporan berdasarkan `created_at`. Data wajib diberikan oleh pemanggil; komponen tidak membuat aktivitas sendiri. Saat daftar kosong, dashboard menampilkan keadaan kosong, bukan grafik buatan.
- **Galeri laporan** — warga dapat melampirkan foto JPEG, PNG, atau WebP hingga 5 MB saat membuat laporan. File disimpan lokal di `backend/data/report-photos/`; Galeri admin hanya menampilkan foto kategori **Jalan & Trotoar** dan memakai empty state sampai ada foto laporan nyata. Backup database perlu disertai backup folder foto.

Warna, tipografi, dan aturan aksesibilitas ada di `design-system/fixtrack/MASTER.md`. Token Tailwind berada di `web/src/index.css`.

## Integrasi Arduino UNO Q (belum diuji di board)

Alur: browser → FastAPI → DeviceService → Bridge RPC → sketch MCU → LED onboard.

1. Sambungkan UNO Q ke laptop, lalu buka Arduino App Lab dan ikuti panduan setup resmi: https://docs.arduino.cc/tutorials/uno-q/user-manual
2. Buat aplikasi App Lab baru. Salin `arduino/priority_indicator.ino` ke bagian **Sketch**.
3. Salin isi `backend/` ke bagian Python aplikasi, lalu jalankan `python -m app.app_lab_main` dari folder Python tersebut — atau sesuaikan agar App Lab memanggil modul itu. Entry point ini menyalakan Uvicorn di thread daemon dan memanggil `App.run(user_loop=...)`, sehingga loop Bridge tidak memblokir web server.
4. Hubungkan UNO Q dan laptop ke jaringan lokal yang sama (bukan jaringan tamu yang memblokir antardevice).
5. Periksa alamat IP board dari terminal Linux UNO Q (`hostname -I`), lalu buka `http://ALAMAT-IP-UNO-Q:8000` untuk API atau jalankan frontend Vite di laptop dengan `FIXTRACK_API_TARGET=http://ALAMAT-IP-UNO-Q:8000 npm run dev`.
6. Klik **Prioritas** pada sebuah laporan. LED onboard harus merah; saat semua prioritas selesai/dicabut, hijau. Amati langsung di board sebelum mengklaim integrasi berhasil.

Catatan penting:

- Jangan menghubungkan browser langsung ke port serial internal UNO Q; Arduino Router mengelolanya. Bridge RPC adalah jalur resmi.
- Status perangkat tidak ditampilkan di antarmuka. Sinkronisasi indikator hanya dijalankan melalui adapter internal dan belum diverifikasi pada board.
- Matriks LED adalah stretch goal dan tidak termasuk implementasi ini.
- Belum ada GPS, peta, chat, AI, atau integrasi email. Autentikasi sudah tersedia, tetapi aplikasi belum dinilai untuk deployment produksi pemerintah.

## Alur penggunaan

1. Buka homepage lalu daftar sebagai warga melalui **Buat laporan**.
2. Kirim laporan dan pantau statusnya dari `/dashboard`; akun warga hanya melihat laporan miliknya. Foto kondisi dapat dilampirkan secara opsional.
3. Buat akun admin dengan CLI tepercaya, lalu masuk melalui `/login`; admin diarahkan ke `/admin`.
4. Admin meninjau antrean, membuka detail laporan, menetapkan prioritas, dan memperbarui status dengan catatan.

## Batas yang jujur

- Autentikasi menggunakan sesi lokal dan Argon2; verifikasi email, pemulihan kata sandi, serta pembatasan laju login belum diimplementasikan.
- Prioritas ditetapkan manual oleh petugas; tidak ada skor otomatis yang digunakan untuk mengurutkan laporan.
- Mode Bridge dan board UNO Q belum diverifikasi pada perangkat fisik.
