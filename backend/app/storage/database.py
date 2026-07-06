import sys
from collections.abc import Generator
from os import getenv

from sqlalchemy import create_engine
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import Session, sessionmaker


DEFAULT_DATABASE_URL = (
    "postgresql+psycopg://postgres:postgres@localhost:5432/medical_digital_twin"
)

DATABASE_URL = getenv("DATABASE_URL") or DEFAULT_DATABASE_URL

try:
    # If using postgres, verify connectivity.
    if DATABASE_URL.startswith("postgresql"):
        engine = create_engine(DATABASE_URL, pool_pre_ping=True, connect_args={"connect_timeout": 2})
        # Test connection quickly
        with engine.connect() as conn:
            pass
    else:
        engine = create_engine(DATABASE_URL, pool_pre_ping=True)
except (OperationalError, Exception) as e:
    # If connection fails, fallback to a local SQLite file for seamless demo operation.
    print(f"Database connection failed: {e}", file=sys.stderr)
    print("Falling back to local SQLite database: sqlite:///medical_digital_twin.db", file=sys.stderr)
    DATABASE_URL = "sqlite:///medical_digital_twin.db"
    engine = create_engine(
        DATABASE_URL,
        connect_args={"check_same_thread": False}
    )

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
)


def get_db_session() -> Generator[Session, None, None]:
    """Yield a SQLAlchemy session for request-scoped persistence work."""
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()
