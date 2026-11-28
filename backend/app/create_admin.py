"""Provision an administrator account from a trusted local shell."""

from __future__ import annotations

import getpass
import re

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from .database import SessionLocal, init_db
from .models import User
from .security import hash_password


def main() -> None:
    email = input("Email admin: ").strip().casefold()
    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        raise SystemExit("Format email tidak valid.")

    full_name = input("Nama admin: ").strip()
    if len(full_name) < 2 or len(full_name) > 120:
        raise SystemExit("Nama admin harus berisi 2–120 karakter.")

    password = getpass.getpass("Kata sandi (minimal 12 karakter): ")
    if len(password) < 12 or len(password) > 128:
        raise SystemExit("Kata sandi harus berisi 12–128 karakter.")
    if password != getpass.getpass("Ulangi kata sandi: "):
        raise SystemExit("Kata sandi tidak cocok.")

    init_db()
    with SessionLocal() as db:
        if db.scalar(select(User.id).where(User.email == email)) is not None:
            raise SystemExit("Email sudah terdaftar. Gunakan email admin lain.")
        db.add(
            User(
                email=email,
                full_name=full_name,
                password_hash=hash_password(password),
                role="admin",
            )
        )
        try:
            db.commit()
        except IntegrityError as error:
            db.rollback()
            raise SystemExit("Akun tidak dapat dibuat karena email sudah digunakan.") from error
    print(f"Akun admin untuk {email} berhasil dibuat.")


if __name__ == "__main__":
    main()
