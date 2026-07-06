"""A2A message subscriber abstraction."""

from app.a2a.broker import A2AHandler, Broker


class A2ASubscriber:
    """Subscribes agents to A2A messages through a broker abstraction."""

    def __init__(self, broker: Broker) -> None:
        """Initialize the subscriber with a broker transport."""
        self._broker = broker

    async def subscribe(self, agent: str, handler: A2AHandler) -> None:
        """Subscribe an agent handler to messages routed to that agent."""
        await self._broker.subscribe(
            queue_name=f"a2a.{agent}",
            routing_key=agent,
            handler=handler,
        )
