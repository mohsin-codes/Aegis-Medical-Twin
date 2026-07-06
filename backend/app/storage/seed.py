"""Database seeding logic for demo users, assignments, and sample data."""

import hashlib
from datetime import datetime, timedelta
from uuid import UUID
from sqlalchemy.orm import Session

from app.models.user import User, DoctorPatientAssignment
from app.models.patient import Patient
from app.models.event import Event
from app.models.simulation import Simulation
from app.models.twin_state import TwinState
from app.models.agent_log import AgentLog


def hash_password(password: str) -> str:
    """Hash password using SHA-256."""
    return hashlib.sha256(password.encode("utf-8")).hexdigest()


def seed_data(db: Session) -> None:
    """Pre-seed database with admin, doctor, patients, and initial twin histories."""
    # Check if admin user is already seeded
    admin_user = db.query(User).filter_by(username="admin").first()
    if admin_user is not None:
        return  # Database already seeded

    # 1. Create Admin
    admin = User(
        username="admin",
        password_hash=hash_password("admin123"),
        role="admin",
    )
    db.add(admin)

    # 2. Create Doctor
    doctor_id = UUID("00000000-0000-0000-0000-000000000003")
    doctor = User(
        id=doctor_id,
        username="doctor",
        password_hash=hash_password("doctor123"),
        role="doctor",
    )
    db.add(doctor)

    # 3. Create Patients (Patient records + User records)
    patient1_id = UUID("00000000-0000-0000-0000-000000000001")
    patient2_id = UUID("00000000-0000-0000-0000-000000000002")

    p1_record = Patient(id=patient1_id)
    p2_record = Patient(id=patient2_id)
    db.add(p1_record)
    db.add(p2_record)
    db.flush()

    p1_user = User(
        username="patient1",
        password_hash=hash_password("patient123"),
        role="patient",
        patient_id=patient1_id,
    )
    p2_user = User(
        username="patient2",
        password_hash=hash_password("patient123"),
        role="patient",
        patient_id=patient2_id,
    )
    db.add(p1_user)
    db.add(p2_user)

    # 4. Doctor-Patient Assignments
    assign1 = DoctorPatientAssignment(doctor_id=doctor_id, patient_id=patient1_id)
    assign2 = DoctorPatientAssignment(doctor_id=doctor_id, patient_id=patient2_id)
    db.add(assign1)
    db.add(assign2)

    # 5. Twin States
    ts1 = TwinState(
        patient_id=patient1_id,
        glucose=120.0,
        insulin_sensitivity=0.05,
        risk_state="low",
    )
    ts2 = TwinState(
        patient_id=patient2_id,
        glucose=150.0,
        insulin_sensitivity=0.04,
        risk_state="medium",
    )
    db.add(ts1)
    db.add(ts2)

    # 6. Sample Events
    now = datetime.now()
    e1 = Event(
        patient_id=patient1_id,
        glucose=110.0,
        insulin=2.0,
        carbs=30.0,
        event_timestamp=now - timedelta(hours=2),
    )
    e2 = Event(
        patient_id=patient1_id,
        glucose=130.0,
        insulin=1.5,
        carbs=40.0,
        event_timestamp=now - timedelta(hours=1),
    )
    e3 = Event(
        patient_id=patient2_id,
        glucose=160.0,
        insulin=3.0,
        carbs=50.0,
        event_timestamp=now - timedelta(hours=2),
    )
    db.add(e1)
    db.add(e2)
    db.add(e3)

    # 7. Sample Simulations
    s1 = Simulation(
        patient_id=patient1_id,
        insulin_adjustment=1.0,
        predicted_glucose=105.0,
        risk_change="lower",
    )
    s2 = Simulation(
        patient_id=patient2_id,
        insulin_adjustment=-0.5,
        predicted_glucose=170.0,
        risk_change="higher",
    )
    db.add(s1)
    db.add(s2)

    # 8. Sample Agent Logs
    db.add(
        AgentLog(
            patient_id=patient1_id,
            agent="Ingestion Agent",
            event="Seeded initial ingestion events and physiological measurements",
            state="complete",
        )
    )
    db.add(
        AgentLog(
            patient_id=patient1_id,
            agent="Twin Agent",
            event="Initialized digital twin state prediction models",
            state="complete",
        )
    )
    db.add(
        AgentLog(
            patient_id=patient2_id,
            agent="Ingestion Agent",
            event="Seeded initial ingestion events and physiological measurements",
            state="complete",
        )
    )
    db.add(
        AgentLog(
            patient_id=patient2_id,
            agent="Twin Agent",
            event="Initialized digital twin state prediction models",
            state="complete",
        )
    )

    db.commit()
