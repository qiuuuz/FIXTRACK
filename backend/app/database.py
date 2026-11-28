"""Database engine, session dependency and one-time schema creation."""

from __future__ import annotations

from collections.abc import Generator
from pathlib import Path

from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import Session, sessionmaker

from .config import DATABASE_URL

connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(DATABASE_URL, connect_args=connect_args)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db() -> None:
    from .models import Base  # imported here so models are registered before create_all

    if DATABASE_URL.startswith("sqlite"):
        db_file = DATABASE_URL.split("sqlite:///", 1)[-1]
        if db_file and db_file != ":memory:":
            Path(db_file).parent.mkdir(parents=True, exist_ok=True)
    Base.metadata.create_all(bind=engine)
    if "reports" in inspect(engine).get_table_names():
        report_columns = {column["name"] for column in inspect(engine).get_columns("reports")}
        if "created_by_id" not in report_columns:
            with engine.begin() as connection:
                connection.execute(
                    text(
                        "ALTER TABLE reports ADD COLUMN created_by_id "
                        "INTEGER REFERENCES users(id) ON DELETE SET NULL"
                    )
                )
        if "photo_path" not in report_columns:
            with engine.begin() as connection:
                connection.execute(text("ALTER TABLE reports ADD COLUMN photo_path VARCHAR(255)"))
