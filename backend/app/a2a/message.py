"""A2A message schema for brokered agent communication."""

from datetime import datetime, timezone
from typing import Any
from uuid import UUID, uuid4

from pydantic import BaseModel, ConfigDict, Field


class A2AMessage(BaseModel):
    """Message envelope for brokered agent-to-agent communication."""

    model_config = ConfigDict(extra="forbid")

    message_id: UUID = Field(default_factory=uuid4)
    correlation_id: UUID = Field(default_factory=uuid4)
    sender_agent: str = Field(min_length=1)
    target_agent: str = Field(min_length=1)
    message_type: str = Field(min_length=1)
    payload: dict[str, Any] = Field(default_factory=dict)
    hop_count: int = Field(default=0, ge=0)
    max_hops: int = Field(default=5, ge=1)
    timestamp: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )

    def can_forward(self) -> bool:
        """Return whether the message can be forwarded without looping."""
        return self.hop_count < self.max_hops

    def next_hop(self) -> "A2AMessage":
        """Return a copy of the message advanced by one broker hop."""
        if not self.can_forward():
            raise ValueError("A2A message exceeded maximum hop count.")
        return self.model_copy(update={"hop_count": self.hop_count + 1})
