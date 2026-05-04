"""Kafka response consumer — resolves pending request futures."""

import asyncio
import json
import logging
from aiokafka import AIOKafkaConsumer

logger = logging.getLogger(__name__)

_pending: dict[str, asyncio.Future] = {}
_consumer_task: asyncio.Task | None = None


def register_pending(correlation_id: str, future: asyncio.Future) -> None:
    _pending[correlation_id] = future


def _resolve(correlation_id: str, data: dict) -> None:
    future = _pending.pop(correlation_id, None)
    if future and not future.done():
        future.set_result(data)


async def _consume_loop(bootstrap_servers: str) -> None:
    consumer = AIOKafkaConsumer(
        "nl2sql.responses",
        "query.responses",
        bootstrap_servers=bootstrap_servers,
        group_id="api-gateway-responses",
        value_deserializer=lambda v: json.loads(v.decode("utf-8")),
        auto_offset_reset="latest",
    )
    try:
        await consumer.start()
    except Exception as e:
        logger.error(f"[Kafka] Consumer failed to connect: {e}")
        return

    logger.info("[Kafka] Response consumer started — listening on nl2sql.responses, query.responses")
    try:
        async for msg in consumer:
            data = msg.value
            correlation_id = data.get("correlation_id")
            if correlation_id:
                _resolve(correlation_id, data)
    except asyncio.CancelledError:
        pass
    finally:
        await consumer.stop()


async def start_consumer(bootstrap_servers: str) -> None:
    global _consumer_task
    try:
        _consumer_task = asyncio.create_task(_consume_loop(bootstrap_servers))
    except Exception as e:
        logger.warning(f"[Kafka] Consumer failed to start: {e}")


async def stop_consumer() -> None:
    global _consumer_task
    if _consumer_task:
        _consumer_task.cancel()
        try:
            await _consumer_task
        except asyncio.CancelledError:
            pass
        _consumer_task = None
