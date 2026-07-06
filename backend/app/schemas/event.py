"""Request schemas for medical digital twin event ingestion."""

from datetime import datetime
from typing import Annotated
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


PositiveGlucose = Annotated[float, Field(gt=0, allow_inf_nan=False)]
NonNegativeMetric = Annotated[float, Field(ge=0, allow_inf_nan=False)]


class EventRequest(BaseModel):
    """Input payload describing a measured patient event."""

    model_config = ConfigDict(extra="forbid")

    patient_id: UUID
    glucose: PositiveGlucose
    insulin: NonNegativeMetric
    carbs: NonNegativeMetric
    timestamp: datetime
