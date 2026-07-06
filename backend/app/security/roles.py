"""Role definitions for authenticated principals."""

from enum import Enum


class Role(str, Enum):
    """Supported application roles."""

    PATIENT = "patient"
    DOCTOR = "doctor"
    ADMIN = "admin"
    AGENT = "agent"
