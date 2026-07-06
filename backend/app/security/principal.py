"""Authenticated principal model."""

from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.security.roles import Role


class AuthenticatedPrincipal(BaseModel):
    """Identity and authorization context derived from validated JWT claims."""

    model_config = ConfigDict(frozen=True)

    user_id: str = Field(min_length=1)
    patient_id: UUID | None = None
    role: Role
    permissions: frozenset[str] = Field(default_factory=frozenset)
    assigned_patient_ids: frozenset[UUID] = Field(default_factory=frozenset)
