"""Auth0-compatible JWT validation utilities."""

from functools import lru_cache
from os import getenv
from typing import Any
from uuid import UUID

import jwt
from jwt import PyJWKClient

from app.security.principal import AuthenticatedPrincipal
from app.security.roles import Role


DEFAULT_AUTH_ALGORITHMS = "RS256"
ROLE_CLAIM_NAMES = (
    "https://medical-digital-twin/role",
    "role",
)
PATIENT_ID_CLAIM_NAMES = (
    "https://medical-digital-twin/patient_id",
    "patient_id",
)
ASSIGNED_PATIENT_IDS_CLAIM_NAMES = (
    "https://medical-digital-twin/assigned_patient_ids",
    "assigned_patient_ids",
)


class AuthenticationError(Exception):
    """Raised when JWT validation or principal extraction fails."""


def generate_access_token(
    user_id: str,
    role: str,
    patient_id: UUID | None = None,
    assigned_patient_ids: list[UUID] | None = None,
) -> str:
    """Generate a local JWT access token for demo authentication."""
    from datetime import datetime, timedelta
    secret = getenv("JWT_SECRET", "demo-secret-key-12345")
    claims = {
        "sub": user_id,
        "role": role,
        "exp": datetime.utcnow() + timedelta(days=7),
        "nbf": datetime.utcnow(),
        "iat": datetime.utcnow(),
    }
    if patient_id:
        claims["patient_id"] = str(patient_id)
    if assigned_patient_ids:
        claims["assigned_patient_ids"] = [str(pid) for pid in assigned_patient_ids]

    return jwt.encode(claims, secret, algorithm="HS256")


def validate_access_token(token: str) -> AuthenticatedPrincipal:
    """Validate a JWT access token and return its authenticated principal."""
    # Try local decode first (for demo / registered users)
    try:
        secret = getenv("JWT_SECRET", "demo-secret-key-12345")
        claims = jwt.decode(token, secret, algorithms=["HS256"])
        return principal_from_claims(claims)
    except jwt.PyJWTError:
        # Fall back to Auth0 validation
        claims = decode_access_token(token)
        return principal_from_claims(claims)


def decode_access_token(token: str) -> dict[str, Any]:
    """Decode and validate a JWT access token using Auth0-compatible JWKS."""
    auth_domain = _required_env("AUTH_DOMAIN")
    auth_audience = _required_env("AUTH_AUDIENCE")
    algorithms = _auth_algorithms()

    try:
        signing_key = _jwks_client(auth_domain).get_signing_key_from_jwt(token)
        return jwt.decode(
            token,
            signing_key.key,
            algorithms=algorithms,
            audience=auth_audience,
            issuer=_issuer(auth_domain),
        )
    except jwt.PyJWTError as exc:
        raise AuthenticationError("Invalid authentication token.") from exc


def principal_from_claims(claims: dict[str, Any]) -> AuthenticatedPrincipal:
    """Build an authenticated principal from validated JWT claims."""
    user_id = claims.get("sub")
    if not isinstance(user_id, str) or not user_id:
        raise AuthenticationError("Token is missing a valid subject claim.")

    role = _extract_role(claims)
    return AuthenticatedPrincipal(
        user_id=user_id,
        patient_id=_extract_patient_id(claims),
        role=role,
        permissions=frozenset(_extract_permissions(claims)),
        assigned_patient_ids=frozenset(_extract_assigned_patient_ids(claims)),
    )


def _extract_role(claims: dict[str, Any]) -> Role:
    """Extract the role claim from validated JWT claims."""
    for claim_name in ROLE_CLAIM_NAMES:
        value = claims.get(claim_name)
        if isinstance(value, str):
            try:
                return Role(value.lower())
            except ValueError as exc:
                raise AuthenticationError(
                    "Token contains an unsupported role."
                ) from exc

    raise AuthenticationError("Token is missing a role claim.")


def _extract_patient_id(claims: dict[str, Any]) -> UUID | None:
    """Extract patient identity from validated JWT claims, if present."""
    for claim_name in PATIENT_ID_CLAIM_NAMES:
        value = claims.get(claim_name)
        if value is None:
            continue
        if not isinstance(value, str):
            raise AuthenticationError("Token patient_id claim must be a string UUID.")
        try:
            return UUID(value)
        except ValueError as exc:
            raise AuthenticationError(
                "Token patient_id claim is not a valid UUID."
            ) from exc

    return None


def _extract_permissions(claims: dict[str, Any]) -> set[str]:
    """Extract permissions from Auth0 permissions or OAuth scope claims."""
    permissions: set[str] = set()

    raw_permissions = claims.get("permissions")
    if isinstance(raw_permissions, list):
        permissions.update(
            permission for permission in raw_permissions if isinstance(permission, str)
        )

    raw_scope = claims.get("scope")
    if isinstance(raw_scope, str):
        permissions.update(raw_scope.split())

    return permissions


def _extract_assigned_patient_ids(claims: dict[str, Any]) -> set[UUID]:
    """Extract assigned patient IDs for clinician authorization."""
    for claim_name in ASSIGNED_PATIENT_IDS_CLAIM_NAMES:
        value = claims.get(claim_name)
        if value is None:
            continue
        if not isinstance(value, list):
            raise AuthenticationError(
                "Token assigned_patient_ids claim must be a list."
            )

        patient_ids: set[UUID] = set()
        for raw_patient_id in value:
            if not isinstance(raw_patient_id, str):
                raise AuthenticationError(
                    "Assigned patient IDs must be string UUIDs."
                )
            try:
                patient_ids.add(UUID(raw_patient_id))
            except ValueError as exc:
                raise AuthenticationError(
                    "Assigned patient IDs must be valid UUIDs."
                ) from exc
        return patient_ids

    return set()


def _auth_algorithms() -> list[str]:
    """Return configured JWT algorithms."""
    raw_algorithms = getenv("AUTH_ALGORITHMS", DEFAULT_AUTH_ALGORITHMS)
    algorithms = [
        algorithm.strip()
        for algorithm in raw_algorithms.split(",")
        if algorithm.strip()
    ]
    if not algorithms:
        raise AuthenticationError("AUTH_ALGORITHMS must not be empty.")
    return algorithms


@lru_cache
def _jwks_client(auth_domain: str) -> PyJWKClient:
    """Return a cached JWKS client for the configured Auth0 domain."""
    return PyJWKClient(f"{_issuer(auth_domain)}.well-known/jwks.json")


def _issuer(auth_domain: str) -> str:
    """Normalize Auth0 domain into an issuer URL."""
    normalized_domain = auth_domain.strip().rstrip("/")
    if not normalized_domain:
        raise AuthenticationError("AUTH_DOMAIN must not be empty.")
    if not normalized_domain.startswith(("https://", "http://")):
        normalized_domain = f"https://{normalized_domain}"
    return f"{normalized_domain}/"


def _required_env(name: str) -> str:
    """Read a required environment variable."""
    value = getenv(name)
    if not value:
        raise AuthenticationError(f"{name} is required for authentication.")
    return value
