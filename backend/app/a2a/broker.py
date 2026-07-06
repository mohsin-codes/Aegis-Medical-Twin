"""RabbitMQ-compatible broker abstractions for A2A messaging."""

from collections.abc import Awaitable, Callable
from typing import Protocol

from app.a2a.message import A2AMessage


A2AHandler = Callable[[A2AMessage], Awaitable[None]]


class Broker(Protocol):
    """Transport abstraction compatible with RabbitMQ-style brokers."""

    async def publish(
        self,
        *,
        exchange: str,
        routing_key: str,
        message: A2AMessage,
    ) -> None:
        """Publish a message to an exchange using a routing key."""

    async def subscribe(
        self,
        *,
        queue_name: str,
        routing_key: str,
        handler: A2AHandler,
    ) -> None:
        """Subscribe a queue and handler to a routing key."""
