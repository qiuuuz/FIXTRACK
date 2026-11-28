"""Pydantic request and response schemas."""

from __future__ import annotations

import re
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

ReportStatus = Literal["reported", "reviewed", "in_progress", "done", "follow_up"]
ActorRole = Literal["pelapor", "admin", "petugas"]
UserRole = Literal["user", "admin"]
ActionType = Literal["status_change", "priority_change", "action_note", "report_created"]

CATEGORIES = (
    "Jalan & Trotoar",
    "Penerangan jalan",
    "Drainase",
    "Kebersihan",
    "Taman & Ruang Publik",
    "Aksesibilitas",
    "Fasilitas umum",
    "Lainnya",
)


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class ReportCreate(BaseModel):
    title: str = Field(min_length=4, max_length=200)
    category: str = Field(min_length=2, max_length=60)
    location: str = Field(min_length=2, max_length=160)
    description: str = Field(min_length=8, max_length=4000)

    @model_validator(mode="after")
    def category_is_known(self) -> "ReportCreate":
        if self.category not in CATEGORIES:
            raise ValueError(f"Kategori harus salah satu dari: {', '.join(CATEGORIES)}")
        return self


class AuthRegister(BaseModel):
    email: str = Field(min_length=6, max_length=254)
    full_name: str = Field(min_length=2, max_length=120)
    password: str = Field(min_length=12, max_length=128)

    @model_validator(mode="after")
    def normalize_and_validate_email(self) -> "AuthRegister":
        self.email = self.email.strip().casefold()
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", self.email):
            raise ValueError("Format email tidak valid.")
        self.full_name = self.full_name.strip()
        if len(self.full_name) < 2:
            raise ValueError("Nama lengkap minimal 2 karakter.")
        return self


class AuthLogin(BaseModel):
    email: str = Field(min_length=6, max_length=254)
    password: str = Field(min_length=1, max_length=128)

    @model_validator(mode="after")
    def normalize_email(self) -> "AuthLogin":
        self.email = self.email.strip().casefold()
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", self.email):
            raise ValueError("Format email tidak valid.")
        return self


class UserOut(ORMModel):
    id: int
    email: str
    full_name: str
    role: UserRole
    created_at: datetime


class AuthResponse(BaseModel):
    user: UserOut
    csrf_token: str


class ReportPatch(BaseModel):
    status: ReportStatus | None = None
    is_priority: bool | None = None
    note: str | None = Field(default=None, max_length=2000)

    @model_validator(mode="after")
    def has_an_operation(self) -> "ReportPatch":
        if self.status is None and self.is_priority is None and not (self.note or "").strip():
            raise ValueError("Kirim status, is_priority, atau note")
        return self


class ActionCreate(BaseModel):
    actor_role: ActorRole
    action_type: ActionType
    note: str = Field(min_length=1, max_length=2000)


class ActionOut(ORMModel):
    id: int
    report_id: int
    actor_role: str
    action_type: str
    note: str
    created_at: datetime


class ReportOut(ORMModel):
    id: int
    code: str
    title: str
    category: str
    location: str
    description: str
    status: str
    is_priority: bool
    created_at: datetime
    updated_at: datetime


class ReportDetailOut(ReportOut):
    actions: list[ActionOut]


class GalleryPhotoOut(BaseModel):
    report_id: int
    code: str
    title: str
    category: str
    location: str
    status: ReportStatus
    created_at: datetime
    photo_url: str


class ReportListOut(BaseModel):
    items: list[ReportOut]
    total: int


class HealthOut(BaseModel):
    status: str
    database: str


class ErrorOut(BaseModel):
    error: str
    message: str
    details: list[dict] | None = None
