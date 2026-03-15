"""WebSocket for real-time sensor updates."""
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
import asyncio
import json

router = APIRouter()

# Active connections
connections: list[WebSocket] = []


@router.websocket("/ws/sensors")
async def websocket_sensors(websocket: WebSocket):
    await websocket.accept()
    connections.append(websocket)
    try:
        while True:
            data = await websocket.receive_text()
            try:
                msg = json.loads(data)
                if msg.get("type") == "ping":
                    await websocket.send_json({"type": "pong"})
            except json.JSONDecodeError:
                pass
    except WebSocketDisconnect:
        pass
    finally:
        if websocket in connections:
            connections.remove(websocket)


async def broadcast_sensor_update(data: dict):
    """Broadcast to all connected clients (call from ingest)."""
    msg = json.dumps({"type": "sensor_update", "data": data})
    for ws in connections[:]:
        try:
            await ws.send_text(msg)
        except Exception:
            if ws in connections:
                connections.remove(ws)
