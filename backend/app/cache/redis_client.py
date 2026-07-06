"""Redis client factory for centralized cache access."""

from functools import lru_cache
from os import getenv

from redis import Redis


DEFAULT_REDIS_HOST = "localhost"
DEFAULT_REDIS_PORT = 6379
DEFAULT_REDIS_DB = 0


@lru_cache
def get_redis_client() -> Redis:
    """Create a Redis client configured from environment variables."""
    redis_url = getenv("REDIS_URL")
    if redis_url:
        return Redis.from_url(redis_url, decode_responses=True)

    return Redis(
        host=getenv("REDIS_HOST", DEFAULT_REDIS_HOST),
        port=int(getenv("REDIS_PORT", str(DEFAULT_REDIS_PORT))),
        db=int(getenv("REDIS_DB", str(DEFAULT_REDIS_DB))),
        password=getenv("REDIS_PASSWORD"),
        decode_responses=True,
    )
