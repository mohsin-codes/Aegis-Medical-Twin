"""SQLAlchemy model for persisted digital twin state."""

from datetime import datetime
from uuid import UUID

from sqlalchemy import DateTime, Float, ForeignKey, String, func
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.types import Uuid

from app.models.base import Base


class TwinState(Base):
    """Persisted digital twin state for a patient."""

    __tablename__ = "twin_states"

    patient_id: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("patients.id"),
        primary_key=True,
    )
    glucose: Mapped[float] = mapped_column(Float, nullable=False)
    insulin_sensitivity: Mapped[float] = mapped_column(Float, nullable=False)
    risk_state: Mapped[str] = mapped_column(String, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )
