# FIXTRACK — Public Facility Portal (HACKATHON PROJECT)

FIXTRACK is a public-facility reporting portal: **residents submit reports → government staff review them and set priorities → status and follow-up actions are tracked**.

The interface uses an orange accent (`#F26D38`) and a glass-style design. The database starts without demo reports; reports are created only by users.

## Project Structure

```text
FIXTRACKS-DEV/
├── backend/                 FastAPI + Pydantic + SQLAlchemy + SQLite
│   ├── app/main.py          REST API, authentication, and access rules
│   ├── app/create_admin.py  CLI tool for provisioning admin accounts
│   ├── app/services/device.py   DeviceService, MockDeviceService, BridgeDeviceService
│   ├── app/app_lab_main.py  Arduino App Lab entry point for UNO Q
│   └── data/fixtrack.db     SQLite database (created automatically and not committed)
├── web/                     React + TypeScript + Vite + Tailwind CSS v4
│   ├── public/robots.txt    Static SEO audit file
│   ├── src/App.tsx          Homepage and resident/admin routes
│   └── src/components/
│       ├── HomePage, AuthPage, UserDashboard, AdminDashboard
│       ├── RoadScene, SpecularButton (homepage scrollytelling)
│       ├── GradientASCII (auth and dashboard background)
│       ├── AppShell, GlassSurface, SummaryCards, ReportFilters, ReportList,
│       │   StatusBadge, ReportForm, ReportGallery, ReportDetail, ActionHistory, Toast
│       └── ui/              Locally adapted 21st.dev components:
│                            glass-folder-cards.tsx, contribution-skyline.tsx,
│                            liquid-glass-tab-bar.tsx
├── arduino/
│   └── priority_indicator.ino   MCU sketch: red/green LED through Bridge RPC
└── design-system/fixtrack/MASTER.md   Visual token reference
```

## Run Locally

### Quick start on Windows

From the project root, run:

```powershell
.\run-local.bat
```

The script installs missing dependencies, starts the backend on port `8000`, starts the frontend on port `5173`, and opens the browser. Press `Ctrl+C` in the PowerShell window to stop the processes.

### Manual setup

Requirements:

- Node.js 20.19 or newer
- Python 3.11 or newer
- Python 3.12 is recommended

Python 3.15 may fail with `link.exe` when creating a virtual environment on Windows.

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

Open the address printed by Vite. It is usually `http://localhost:5173`; if that port is in use, Vite automatically selects another port, such as `5174`.

Vite proxies `/api` requests to `http://127.0.0.1:8000`. To access the app from another device on the same network, run:

```powershell
npm run dev -- --host
```

Then open `http://LAPTOP-IP:<vite-port>`. The backend listens on `0.0.0.0:8000`.

## Production Frontend Build

```powershell
npm run build
npm run preview
```

## Accounts and Authentication

- Residents can register through `/register` using an email and a password with at least 12 characters.
- Government admin accounts cannot be registered through the web. Create one from a trusted shell:

  ```powershell
  cd D:\Project-Learn\FIXTRACKS-DEV\backend
  python -m app.create_admin
  ```

- Sign in through `/login`. Users are redirected to the appropriate dashboard based on their role.
- Sessions use `HttpOnly` cookies and expire after 12 hours.
- Residents can read only their own reports. Admin users can access the queue and change report status or priority.
- Requests that change data require an `X-CSRF-Token` header from the login or registration response. The web origin must be included in `FIXTRACK_CORS_ORIGINS`.
- For HTTPS deployments, set `FIXTRACK_ENV=production` to enable secure-session cookies and review the CORS origin configuration.
- Email verification, password recovery, and login rate limiting are not yet implemented.
- This application has not been assessed for government-production compliance or security requirements.

## Optional Configuration

| Variable | Default | Purpose |
|---|---|---|
| `FIXTRACK_DATABASE_URL` | `sqlite:///<root>/backend/data/fixtrack.db` | SQLite database location |
| `FIXTRACK_DEVICE_MODE` | `mock` | Internal adapter for priority-indicator synchronization |
| `FIXTRACK_CORS_ORIGINS` | Local Vite origin | Allowed web origins |
| `FIXTRACK_ENV` | `development` | Set to `production` to make session cookies `Secure` |
| `FIXTRACK_COOKIE_SECURE` | Follows `FIXTRACK_ENV` | Overrides the session-cookie `Secure` attribute |
| `FIXTRACK_API_TARGET` | `http://127.0.0.1:8000` | Vite proxy target when the backend runs on UNO Q |
| `VITE_API_BASE` | Empty (Vite proxy) | API base URL for a separately hosted frontend |

On startup, legacy demo reports and their actions are removed; resident reports remain preserved.

## API

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/health` | Server and database health |
| `POST` | `/api/auth/register` | Register a resident account |
| `POST` | `/api/auth/login` | Sign in and create a session |
| `GET` | `/api/auth/me` | Active-session profile and CSRF token |
| `POST` | `/api/auth/logout` | End the active session |
| `GET` | `/api/reports` | Filter by `search`, `status`, `category`, or `priority_only`; admins see all reports, residents see only their own |
| `POST` | `/api/reports` | Resident creates a multipart report with an optional photo |
| `GET` | `/api/reports/{id}` | Report details and action history; admins can view all reports and residents can view their own |
| `GET` | `/api/gallery` | Admin-only gallery of road-and-sidewalk report photos |
| `GET` | `/api/reports/{id}/photo` | Report photo; only the admin or report owner can access it |
| `PATCH` | `/api/reports/{id}/status` | Admin changes status and priority and adds a note |
| `POST` | `/api/reports/{id}/actions` | Admin adds an action note |

Valid statuses are `reported`, `reviewed`, `in_progress`, `done`, and `follow_up`. Backend rules validate transitions. Marking a report complete requires a note. Priority is manually set and changed by staff.

## Visual and Data Components

- **Homepage scrollytelling** — A local 3D road illustration tracks the scroll position, with a CSS fallback for browsers without WebGL. The call-to-action uses a pointer-following WebGL2 specular effect and retains a CSS fallback. The road visual is illustrative; the page respects `prefers-reduced-motion`. Report locations and descriptions are entered manually; GPS is not available.
- **GradientASCII** — Interactive horizon background used on authentication and `AppShell` pages. The homepage uses its own road illustration.
- **GlassSurface** — CSS glass panel used to frame `AppShell` content, with a 30 px radius, backdrop blur, bright rim, and readable ink text.
- **Liquid Glass Tab Bar** — Single Summary/Reports/Gallery navigation on the government dashboard. It supports click, Tab, ArrowLeft, ArrowRight, Home, End, `aria-selected`, and `aria-controls`.
- **Glass Folder Cards** — Three folders for unhandled, priority, and completed reports. Folder contents come from the currently filtered report data. `art="none"` means no image is shown. Clicking or pressing Enter/Space opens a folder, then selecting a sheet opens report details.
- **Contribution Skyline** — Report activity grouped by `created_at`. The caller supplies the data; the component does not generate activity. An empty report list produces an empty state instead of a fabricated chart.
- **Report gallery** — Residents can attach one JPEG, PNG, or WebP photo up to 5 MB when creating a report. Photos are stored in `backend/data/report-photos/`. The admin gallery shows only Road & Sidewalk photos and remains empty until real photos exist. Database backups must include the photo directory.

Visual colors, typography, and accessibility rules are documented in `design-system/fixtrack/MASTER.md`. Tailwind tokens are located in `web/src/index.css`.

## Arduino UNO Q Integration (Not Tested on Hardware)

Data flow: Browser → FastAPI → DeviceService → Bridge RPC → MCU sketch → onboard LED.

1. Connect UNO Q to the laptop, then open Arduino App Lab and follow the official setup guide: https://docs.arduino.cc/tutorials/uno-q/user-manual
2. Create a new App Lab application. Copy `arduino/priority_indicator.ino` into the **Sketch** section.
3. Copy `backend/` into the Python application section, then run `python -m app.app_lab_main` from the Python folder—or adjust the application to call that module.
4. Connect UNO Q and the laptop to the same local network. Guest networks may block communication between devices.
5. Get the board IP address from the UNO Q Linux terminal using `hostname -I`, open `http://UNO-Q-IP:8000` for the API, or start Vite from the laptop with `FIXTRACK_API_TARGET=http://UNO-Q-IP:8000 npm run dev`.
6. Click **Priority** on a report. The onboard LED should become red. When no priorities remain active or are marked done, it should become green.

Important:

- Do not connect the browser directly to the UNO Q internal serial port. Arduino Router manages that interface.
- The Bridge RPC path is the intended implementation. The device status is not shown in the UI and has not been verified on physical hardware.
- An LED matrix is a stretch goal and is not included.
- GPS, maps, chat, AI, and email integrations are not implemented.

## Usage Flow

1. Open the homepage and register as a resident using **Create Report**.
2. Submit a report and monitor it from `/dashboard`. Resident accounts can see only their own reports. A photo can be attached optionally.
3. Create an admin account with the trusted CLI, then sign in through `/login`. Admin users are redirected to `/admin`.
4. The admin reviews the queue, opens report details, sets priority, and updates status with a note.

## Current Limitations

- Authentication uses local sessions and Argon2.
- Email verification, password recovery, and login rate limiting are not implemented.
- Priority is set manually by staff; no automatic score is used to rank reports.
- Arduino UNO Q Bridge mode and the physical-board integration are not verified.
