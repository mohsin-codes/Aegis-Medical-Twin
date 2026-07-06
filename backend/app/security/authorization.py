"""Authorization policies and FastAPI guards."""

from typing import Annotated
from uuid import UUID

from fastapi import Depends, HTTPException, status

from app.schemas.event import EventRequest
from app.schemas.simulation import SimulationRequest
from app.security.dependencies import get_current_principal
from app.security.principal import AuthenticatedPrincipal
from app.security.roles import Role


class AuthorizationPolicy:
    """Role and permission based authorization policy."""

    @staticmethod
    def can_access_patient(
        principal: AuthenticatedPrincipal,
        patient_id: UUID,
    ) -> bool:
        """Return whether the principal may read patient-scoped resources."""
        if principal.role is Role.ADMIN:
            return True
        if principal.role is Role.PATIENT:
            return principal.patient_id == patient_id
        if principal.role is Role.DOCTOR:
            return patient_id in principal.assigned_patient_ids
        if principal.role is Role.AGENT:
            return _has_any_permission(
                principal,
                f"patient:{patient_id}:access",
                f"patient:{patient_id}:read",
                "patient:*:access",
                "patient:*:read",
            )
        return False

    @staticmethod
    def can_modify_patient(
        principal: AuthenticatedPrincipal,
        patient_id: UUID,
    ) -> bool:
        """Return whether the principal may modify patient-scoped resources."""
        if principal.role is Role.ADMIN:
            return True
        if principal.role is Role.PATIENT:
            return principal.patient_id == patient_id
        if principal.role is Role.DOCTOR:
            return patient_id in principal.assigned_patient_ids
        if principal.role is Role.AGENT:
            return _has_any_permission(
                principal,
                f"patient:{patient_id}:modify",
                f"patient:{patient_id}:write",
                "patient:*:modify",
                "patient:*:write",
            )
        return False

    @staticmethod
    def can_run_simulation(
        principal: AuthenticatedPrincipal,
        patient_id: UUID,
    ) -> bool:
        """Return whether the principal may run simulations for a patient."""
        if principal.role is Role.ADMIN:
            return True
        if principal.role is Role.PATIENT:
            return principal.patient_id == patient_id
        if principal.role is Role.DOCTOR:
            return patient_id in principal.assigned_patient_ids
        if principal.role is Role.AGENT:
            return _has_any_permission(
                principal,
                f"patient:{patient_id}:simulate",
                "patient:*:simulate",
            )
        return False


policy = AuthorizationPolicy()


async def authorize_patient_access(
    patient_id: UUID,
    principal: Annotated[
        AuthenticatedPrincipal,
        Depends(get_current_principal),
    ],
) -> UUID:
    """Authorize read access to a patient-scoped resource."""
    _raise_forbidden_unless(policy.can_access_patient(principal, patient_id))
    return patient_id


async def authorize_event_write(
    event: EventRequest,
    principal: Annotated[
        AuthenticatedPrincipal,
        Depends(get_current_principal),
    ],
) -> EventRequest:
    """Authorize event creation for the event's target patient."""
    _raise_forbidden_unless(
        policy.can_modify_patient(principal, event.patient_id)
    )
    return event


async def authorize_simulation_run(
    request: SimulationRequest,
    principal: Annotated[
        AuthenticatedPrincipal,
        Depends(get_current_principal),
    ],
) -> SimulationRequest:
    """Authorize simulation execution for the request's target patient."""
    _raise_forbidden_unless(
        policy.can_run_simulation(principal, request.patient_id)
    )
    return request


def _has_any_permission(
    principal: AuthenticatedPrincipal,
    *permissions: str,
) -> bool:
    """Return whether the principal has any listed permission."""
    return any(permission in principal.permissions for permission in permissions)


def _raise_forbidden_unless(is_allowed: bool) -> None:
    """Raise a standard authorization error unless access is allowed."""
    if not is_allowed:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized for this patient.",
        )
