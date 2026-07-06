"""FastAPI authentication and authorization dependencies."""

from collections.abc import Callable
from typing import Annotated
from uuid import UUID

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.security.auth import AuthenticationError, validate_access_token
from app.security.principal import AuthenticatedPrincipal
from app.security.roles import Role


bearer_scheme = HTTPBearer(auto_error=False)


async def get_current_principal(
    credentials: Annotated[
        HTTPAuthorizationCredentials | None,
        Depends(bearer_scheme),
    ],
) -> AuthenticatedPrincipal:
    """Return the authenticated principal from a bearer token."""
    if credentials is None or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication credentials were not provided.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        return validate_access_token(credentials.credentials)
    except AuthenticationError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(exc),
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc


async def get_current_patient_id(
    principal: Annotated[
        AuthenticatedPrincipal,
        Depends(get_current_principal),
    ],
) -> UUID:
    """Return the patient identity derived from validated JWT claims."""
    if principal.patient_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Authenticated principal is not associated with a patient.",
        )
    return principal.patient_id


def require_roles(
    *allowed_roles: Role,
) -> Callable[[AuthenticatedPrincipal], AuthenticatedPrincipal]:
    """Create a dependency guard that requires one of the allowed roles."""
    allowed_role_set = set(allowed_roles)

    async def guard(
        principal: Annotated[
            AuthenticatedPrincipal,
            Depends(get_current_principal),
        ],
    ) -> AuthenticatedPrincipal:
        """Validate that the current principal has an allowed role."""
        if principal.role not in allowed_role_set:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient role for this operation.",
            )
        return principal

    return guard


def require_permissions(
    *required_permissions: str,
) -> Callable[[AuthenticatedPrincipal], AuthenticatedPrincipal]:
    """Create a dependency guard that requires all given permissions."""
    required_permission_set = set(required_permissions)

    async def guard(
        principal: Annotated[
            AuthenticatedPrincipal,
            Depends(get_current_principal),
        ],
    ) -> AuthenticatedPrincipal:
        """Validate that the current principal has required permissions."""
        if not required_permission_set.issubset(principal.permissions):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient permissions for this operation.",
            )
        return principal

    return guard


require_patient = require_roles(Role.PATIENT)
require_doctor = require_roles(Role.DOCTOR)
require_admin = require_roles(Role.ADMIN)
require_agent = require_roles(Role.AGENT)
