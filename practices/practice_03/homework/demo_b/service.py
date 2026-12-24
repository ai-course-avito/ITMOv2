"""Notify Mini: учебная реализация подписки, без БД и HTTP API."""

subscribers = set()


def subscribe(name):
    if not name.strip():
        raise ValueError("empty name")
    subscribers.add(name.strip())
    return {"subscribed": True}
