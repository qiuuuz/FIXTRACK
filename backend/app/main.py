"""FIXTRACK REST API."""

from __future__ import annotations

from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
import hmac
from pathlib import Path
import secrets
from typing import Annotated
from uuid import uuid4

from fastapi import APIRouter, Depends, FastAPI, File, Form, HTTPException, Query, Request, Response, UploadFile
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import delete, func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .config import CORS_ORIGINS, DATA_DIR, SESSION_COOKIE_NAME, SESSION_COOKIE_SECURE, SESSION_MAX_AGE_SECONDS
from .database import SessionLocal, get_db, init_db
from .models import AuthSession, Report, ReportAction, User
from .schemas import (
    ActionCreate,
    ActionOut,
    AuthLogin,
    AuthRegister,
    AuthResponse,
    ErrorOut,
    GalleryPhotoOut,
    HealthOut,
    ReportCreate,
    ReportDetailOut,
    ReportListOut,
    ReportOut,
    ReportPatch,
    UserOut,
)
from .security import PASSWORD_HASHER, hash_password, hash_token, verify_password
from .services.device import build_device_service

device_service = build_device_service()
DUMMY_PASSWORD_HASH = hash_password("not-a-real-user-password")
PHOTO_STORAGE_DIR = DATA_DIR / "report-photos"
MAX_PHOTO_BYTES = 5 * 1024 * 1024
PHOTO_SIGNATURES = (
    (b"\x89PNG\r\n\x1a\n", ".png", "image/png"),
    (b"\xff\xd8\xff", ".jpg", "image/jpeg"),
)

ALLOWED_TRANSITIONS: dict[str, set[str]] = {
    "reported": {"reviewed", "in_progress", "follow_up"},
    "reviewed": {"in_progress", "follow_up"},
    "in_progress": {"done", "follow_up", "reviewed"},
    "follow_up": {"in_progress", "reviewed", "done"},
    "done": {"follow_up"},
}

STATUS_LABELS = {
    "reported": "Dilaporkan",
    "reviewed": "Ditinjau",
    "in_progress": "Ditangani",
    "done": "Selesai",
    "follow_up": "Perlu tindak lanjut",
}


class ApiError(Exception):
    def __init__(self, status_code: int, code: str, message: str, details: list[dict] | None = None) -> None:
        self.status_code = status_code
        self.code = code
        self.message = message
        self.details = details


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    with SessionLocal() as db:
        legacy_reports = db.scalars(select(Report).where(Report.source == "demo")).all()
        for report in legacy_reports:
            db.delete(report)
        if legacy_reports:
            db.commit()
        has_priority = db.scalar(
            select(func.count()).select_from(Report).where(Report.is_priority.is_(True), Report.status != "done")
        )
    device_service.set_priority(bool(has_priority))
    yield


app = FastAPI(
    title="FIXTRACK API",
    description="Portal pelaporan dan penanganan fasilitas publik.",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_methods=["GET", "POST", "PATCH"],
    allow_headers=["Content-Type", "X-CSRF-Token"],
    allow_credentials=True,
)


@app.exception_handler(ApiError)
async def api_error_handler(_: Request, exc: ApiError) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content=ErrorOut(error=exc.code, message=exc.message, details=exc.details).model_dump(),
    )


@app.exception_handler(RequestValidationError)
async def validation_error_handler(_: Request, exc: RequestValidationError) -> JSONResponse:
    details = [
        {"field": ".".join(str(part) for part in err.get("loc", [])[1:]), "message": err.get("msg", "")}
        for err in exc.errors()
    ]
    return JSONResponse(
        status_code=422,
        content=ErrorOut(error="VALIDATION_ERROR", message="Data yang dikirim tidak valid.", details=details).model_dump(),
    )


@app.exception_handler(HTTPException)
async def http_error_handler(_: Request, exc: HTTPException) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content=ErrorOut(error="HTTP_ERROR", message=str(exc.detail)).model_dump(),
    )


def get_report_or_404(db: Session, report_id: int) -> Report:
    report = db.get(Report, report_id)
    if report is None:
        raise ApiError(404, "NOT_FOUND", f"Laporan #{report_id} tidak ditemukan.")
    return report


def add_action(db: Session, report: Report, actor_role: str, action_type: str, note: str) -> ActionOut:
    action = ReportAction(
        report_id=report.id,
        actor_role=actor_role,
        action_type=action_type,
        note=note,
    )
    db.add(action)
    db.flush()
    return ActionOut.model_validate(action)


def sync_device_from_db(db: Session) -> None:
    active = db.scalar(
        select(func.count()).select_from(Report).where(Report.is_priority.is_(True), Report.status != "done")
    )
    device_service.set_priority(bool(active))


async def store_report_photo(photo: UploadFile | None) -> str | None:
    if photo is None:
        return None

    content = await photo.read(MAX_PHOTO_BYTES + 1)
    if len(content) > MAX_PHOTO_BYTES:
        raise ApiError(413, "PHOTO_TOO_LARGE", "Ukuran foto maksimal 5 MB.")

    photo_type = next(
        ((extension, media_type) for signature, extension, media_type in PHOTO_SIGNATURES if content.startswith(signature)),
        None,
    )
    if photo_type is None and len(content) >= 12 and content[:4] == b"RIFF" and content[8:12] == b"WEBP":
        photo_type = (".webp", "image/webp")
    if photo_type is None:
        raise ApiError(415, "INVALID_PHOTO", "Gunakan foto JPEG, PNG, atau WebP yang valid.")

    extension, _ = photo_type
    file_name = f"{uuid4().hex}{extension}"
    PHOTO_STORAGE_DIR.mkdir(parents=True, exist_ok=True)
    (PHOTO_STORAGE_DIR / file_name).write_bytes(content)
    return file_name


def utcnow_naive() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def is_expired(expires_at: datetime) -> bool:
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    return expires_at <= datetime.now(timezone.utc)


def require_trusted_origin(request: Request) -> None:
    origin = request.headers.get("origin")
    if not origin or origin.rstrip("/") not in CORS_ORIGINS:
        raise HTTPException(status_code=403, detail="Origin tidak diizinkan.")


def get_current_session(request: Request, db: Session = Depends(get_db)) -> AuthSession:
    raw_token = request.cookies.get(SESSION_COOKIE_NAME)
    if not raw_token:
        raise HTTPException(status_code=401, detail="Silakan masuk terlebih dahulu.")

    session = db.scalar(select(AuthSession).where(AuthSession.token_hash == hash_token(raw_token)))
    if session is None or is_expired(session.expires_at):
        if session is not None:
            db.delete(session)
            db.commit()
        raise HTTPException(status_code=401, detail="Sesi tidak valid atau sudah berakhir.")
    return session


def get_current_user(
    session: AuthSession = Depends(get_current_session),
    db: Session = Depends(get_db),
) -> User:
    user = db.get(User, session.user_id)
    if user is None or not user.is_active:
        raise HTTPException(status_code=401, detail="Akun tidak aktif.")
    return user


def require_csrf(
    request: Request,
    session: AuthSession = Depends(get_current_session),
) -> None:
    supplied_token = request.headers.get("X-CSRF-Token", "")
    if not supplied_token or not hmac.compare_digest(supplied_token, session.csrf_token):
        raise HTTPException(status_code=403, detail="Token keamanan tidak valid.")


def require_admin(user: User = Depends(get_current_user)) -> User:
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Akses khusus admin pemerintah.")
    return user


def set_session_cookie(response: Response, raw_token: str) -> None:
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=raw_token,
        max_age=SESSION_MAX_AGE_SECONDS,
        httponly=True,
        secure=SESSION_COOKIE_SECURE,
        samesite="lax",
        path="/",
    )


def create_auth_session(db: Session, user: User, response: Response) -> AuthResponse:
    now = utcnow_naive()
    db.execute(delete(AuthSession).where(AuthSession.expires_at <= now))
    raw_token = secrets.token_urlsafe(32)
    csrf_token = secrets.token_urlsafe(32)
    db.add(
        AuthSession(
            user_id=user.id,
            token_hash=hash_token(raw_token),
            csrf_token=csrf_token,
            created_at=now,
            expires_at=now + timedelta(seconds=SESSION_MAX_AGE_SECONDS),
        )
    )
    db.commit()
    set_session_cookie(response, raw_token)
    return AuthResponse(user=UserOut.model_validate(user), csrf_token=csrf_token)


router = APIRouter(prefix="/api")


@router.get("/health", response_model=HealthOut)
def health() -> HealthOut:
    return HealthOut(status="ok", database="sqlite")


@router.post("/auth/register", response_model=AuthResponse, status_code=201)
def register(
    payload: AuthRegister,
    response: Response,
    _: None = Depends(require_trusted_origin),
    db: Session = Depends(get_db),
) -> AuthResponse:
    user = User(
        email=payload.email,
        full_name=payload.full_name,
        password_hash=hash_password(payload.password),
        role="user",
    )
    db.add(user)
    try:
        db.flush()
    except IntegrityError as error:
        db.rollback()
        raise ApiError(409, "EMAIL_EXISTS", "Email sudah terdaftar.") from error
    return create_auth_session(db, user, response)


@router.post("/auth/login", response_model=AuthResponse)
def login(
    payload: AuthLogin,
    response: Response,
    _: None = Depends(require_trusted_origin),
    db: Session = Depends(get_db),
) -> AuthResponse:
    user = db.scalar(select(User).where(User.email == payload.email))
    password_hash = user.password_hash if user is not None else DUMMY_PASSWORD_HASH
    password_valid = verify_password(payload.password, password_hash)
    if user is None or not user.is_active or not password_valid:
        raise HTTPException(status_code=401, detail="Email atau kata sandi tidak cocok.")
    if PASSWORD_HASHER.check_needs_rehash(user.password_hash):
        user.password_hash = hash_password(payload.password)
        db.commit()
    return create_auth_session(db, user, response)


@router.get("/auth/me", response_model=AuthResponse)
def current_auth(
    session: AuthSession = Depends(get_current_session),
    user: User = Depends(get_current_user),
) -> AuthResponse:
    return AuthResponse(user=UserOut.model_validate(user), csrf_token=session.csrf_token)


@router.post("/auth/logout", dependencies=[Depends(require_trusted_origin)])
def logout(
    response: Response,
    session: AuthSession = Depends(get_current_session),
    _: None = Depends(require_csrf),
    db: Session = Depends(get_db),
) -> dict[str, bool]:
    db.delete(session)
    db.commit()
    response.delete_cookie(
        key=SESSION_COOKIE_NAME,
        httponly=True,
        secure=SESSION_COOKIE_SECURE,
        samesite="lax",
        path="/",
    )
    return {"ok": True}


@router.get("/reports", response_model=ReportListOut)
def list_reports(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    search: str = Query(default="", max_length=120),
    status: str | None = Query(default=None),
    category: str | None = Query(default=None),
    priority_only: bool = Query(default=False),
) -> ReportListOut:
    query = select(Report)
    if user.role != "admin":
        query = query.where(Report.created_by_id == user.id)
    if search.strip():
        term = f"%{search.strip()}%"
        query = query.where(
            or_(Report.title.ilike(term), Report.location.ilike(term), Report.code.ilike(term))
        )
    if status and status != "all":
        if status not in ALLOWED_TRANSITIONS:
            raise ApiError(400, "INVALID_FILTER", "Filter status tidak dikenal.")
        query = query.where(Report.status == status)
    if category and category != "all":
        query = query.where(Report.category == category)
    if priority_only:
        query = query.where(Report.is_priority.is_(True), Report.status != "done")

    query = query.order_by(Report.is_priority.desc(), Report.created_at.desc())
    items = db.scalars(query).all()
    return ReportListOut(items=[ReportOut.model_validate(item) for item in items], total=len(items))


@router.post(
    "/reports",
    response_model=ReportOut,
    status_code=201,
    dependencies=[Depends(require_csrf), Depends(require_trusted_origin)],
)
async def create_report(
    payload: Annotated[ReportCreate, Form()],
    photo: Annotated[UploadFile | None, File()] = None,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ReportOut:
    photo_path = await store_report_photo(photo)
    committed = False
    try:
        report = Report(
            title=payload.title.strip(),
            category=payload.category,
            location=payload.location.strip(),
            description=payload.description.strip(),
            # Retain neutral values for legacy non-null database columns.
            hazard_score=0,
            impact_score=0,
            wait_days=0,
            risk_score=0,
            status="reported",
            is_priority=False,
            source="user",
            photo_path=photo_path,
            created_by_id=user.id,
            # `code` is NOT NULL, so use a unique placeholder until the insert gives us an id.
            code=f"TMP-{uuid4().hex[:12]}",
        )
        db.add(report)
        db.flush()
        report.code = f"FT-{report.id:04d}"
        db.add(
            ReportAction(
                report_id=report.id,
                actor_role="pelapor",
                action_type="report_created",
                note="Laporan baru dibuat.",
            )
        )
        db.commit()
        committed = True
        db.refresh(report)
        return ReportOut.model_validate(report)
    finally:
        if not committed and photo_path is not None:
            (PHOTO_STORAGE_DIR / photo_path).unlink(missing_ok=True)


@router.get("/reports/{report_id}", response_model=ReportDetailOut)
def get_report(
    report_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ReportDetailOut:
    report = get_report_or_404(db, report_id)
    if user.role != "admin" and report.created_by_id != user.id:
        raise ApiError(404, "NOT_FOUND", f"Laporan #{report_id} tidak ditemukan.")
    return ReportDetailOut.model_validate(report)


@router.get("/gallery", response_model=list[GalleryPhotoOut])
def list_gallery(
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[GalleryPhotoOut]:
    reports = db.scalars(
        select(Report)
        .where(Report.photo_path.is_not(None), Report.category == "Jalan & Trotoar")
        .order_by(Report.created_at.desc())
    ).all()
    return [
        GalleryPhotoOut(
            report_id=report.id,
            code=report.code,
            title=report.title,
            category=report.category,
            location=report.location,
            status=report.status,
            created_at=report.created_at,
            photo_url=f"/api/reports/{report.id}/photo",
        )
        for report in reports
    ]


@router.get("/reports/{report_id}/photo")
def get_report_photo(
    report_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    report = get_report_or_404(db, report_id)
    if user.role != "admin" and report.created_by_id != user.id:
        raise ApiError(404, "NOT_FOUND", f"Laporan #{report_id} tidak ditemukan.")
    if report.photo_path is None or Path(report.photo_path).name != report.photo_path:
        raise ApiError(404, "PHOTO_NOT_FOUND", "Foto laporan tidak ditemukan.")

    media_types = {".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp"}
    media_type = media_types.get(Path(report.photo_path).suffix)
    photo_file = PHOTO_STORAGE_DIR / report.photo_path
    if media_type is None or not photo_file.is_file():
        raise ApiError(404, "PHOTO_NOT_FOUND", "Foto laporan tidak tersedia.")

    return Response(
        content=photo_file.read_bytes(),
        media_type=media_type,
        headers={"Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff"},
    )


@router.patch(
    "/reports/{report_id}/status",
    response_model=ReportDetailOut,
    dependencies=[Depends(require_csrf), Depends(require_trusted_origin)],
)
def patch_report(
    report_id: int,
    payload: ReportPatch,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> ReportDetailOut:
    report = get_report_or_404(db, report_id)
    note = (payload.note or "").strip()

    if payload.status is not None:
        if payload.status not in ALLOWED_TRANSITIONS[report.status]:
            raise ApiError(
                409,
                "INVALID_TRANSITION",
                f"Tidak bisa mengubah {STATUS_LABELS[report.status]} menjadi {STATUS_LABELS[payload.status]}.",
            )
        if payload.status == "done" and not note:
            raise ApiError(422, "NOTE_REQUIRED", "Catatan tindakan wajib diisi saat menyelesaikan laporan.")

    if payload.is_priority is True and (payload.status == "done" or report.status == "done"):
        raise ApiError(409, "PRIORITY_NOT_ALLOWED", "Laporan selesai tidak bisa ditandai prioritas.")

    changed_status = payload.status is not None and payload.status != report.status
    if changed_status:
        report.status = payload.status
        add_action(
            db,
            report,
            "admin",
            "status_change",
            note or f"Status diubah menjadi {STATUS_LABELS[report.status]}.",
        )

    if payload.is_priority is not None and payload.is_priority != report.is_priority:
        report.is_priority = payload.is_priority
        add_action(
            db,
            report,
            "admin",
            "priority_change",
            note or ("Ditandai prioritas tinggi." if report.is_priority else "Prioritas dicabut."),
        )

    if payload.status == "done" and report.is_priority:
        report.is_priority = False
        add_action(db, report, "admin", "priority_change", "Laporan selesai; prioritas dihapus otomatis.")

    if not changed_status and payload.is_priority is None and note:
        add_action(db, report, "admin", "action_note", note)

    db.commit()
    db.refresh(report)
    sync_device_from_db(db)
    return ReportDetailOut.model_validate(report)


@router.post(
    "/reports/{report_id}/actions",
    response_model=ActionOut,
    status_code=201,
    dependencies=[Depends(require_csrf), Depends(require_trusted_origin)],
)
def create_action(
    report_id: int,
    payload: ActionCreate,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> ActionOut:
    report = get_report_or_404(db, report_id)
    action = add_action(db, report, "admin", payload.action_type, payload.note.strip())
    db.commit()
    return action


app.include_router(router)
