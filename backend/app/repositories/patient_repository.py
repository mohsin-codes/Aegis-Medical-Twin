"""Repository for patient persistence operations."""

from uuid import UUID

from sqlalchemy.orm import Session

from app.models.patient import Patient


class PatientRepository:
    """Encapsulates SQLAlchemy access for patients."""

    def __init__(self, session: Session) -> None:
        """Initialize the repository with a SQLAlchemy session."""
        self._session = session

    def get_by_id(self, patient_id: UUID) -> Patient | None:
        """Return a patient by ID, if it exists."""
        return self._session.get(Patient, patient_id)

    def get_or_create(self, patient_id: UUID) -> Patient:
        """Return an existing patient or create a new one."""
        patient = self.get_by_id(patient_id)
        if patient is not None:
            return patient

        patient = Patient(id=patient_id)
        self._session.add(patient)
        self._session.flush()
        return patient
