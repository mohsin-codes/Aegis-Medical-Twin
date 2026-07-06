"""Response schemas for medical digital twin state views."""

from enum import Enum
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field


PositiveMetric = Annotated[float, Field(gt=0, allow_inf_nan=False)]


class RiskState(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"


class TwinStateResponse(BaseModel):
    """Response payload representing the current digital twin state."""

    model_config = ConfigDict(extra="forbid")

    glucose: PositiveMetric
    insulin_sensitivity: PositiveMetric
    risk_state: RiskState
