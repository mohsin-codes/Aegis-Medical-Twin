"""A2A message publisher abstraction."""

from app.a2a.broker import Broker
from app.a2a.message import A2AMessage


DEFAULT_A2A_EXCHANGE = "medical_digital_twin.a2a"


class A2APublisher:
    """Publishes A2A messages through a broker abstraction."""

    def __init__(
        self,
        broker: Broker,
        exchange: str = DEFAULT_A2A_EXCHANGE,
    ) -> None:
        """Initialize the publisher with a broker transport."""
        self._broker = broker
        self._exchange = exchange

    async def publish(self, message: A2AMessage) -> None:
        """Publish an A2A message if loop-prevention permits forwarding."""
        forwarded_message = message.next_hop()
        await self._broker.publish(
            exchange=self._exchange,
            routing_key=forwarded_message.target_agent,
            message=forwarded_message,
        )
