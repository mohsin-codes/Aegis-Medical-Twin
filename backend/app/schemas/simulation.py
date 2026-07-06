"""Request and response schemas for simulation endpoints."""

from enum import Enum
from typing import Annotated
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


FiniteFloat = Annotated[float, Field(allow_inf_nan=False)]
PositiveGlucose = Annotated[float, Field(gt=0, allow_inf_nan=False)]


class RiskChange(str, Enum):
    """Direction of risk movement after a simulation."""

    LOWER = "lower"
    SAME = "same"
    HIGHER = "higher"


class SimulationRequest(BaseModel):
    """Input payload for requesting a treatment adjustment simulation."""

    model_config = ConfigDict(extra="forbid")

    patient_id: UUID
    insulin_adjustment: FiniteFloat


class SimulationResponse(BaseModel):
    """Response payload containing simulation prediction results."""

    model_config = ConfigDict(extra="forbid")

    predicted_glucose: PositiveGlucose
    risk_change: RiskChange
