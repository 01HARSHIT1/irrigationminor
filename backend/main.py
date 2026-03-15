"""FastAPI application for AI-Driven Digital Twin Smart Irrigation System."""
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import settings
from database import init_db
from api import dashboard, sensors, pump, irrigation, crop, analytics, ingest, websocket


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    from database.seed import seed
    seed()
    yield


app = FastAPI(
    lifespan=lifespan,
    title="Smart Irrigation Digital Twin API",
    description="IoT sensor monitoring, pump health, irrigation, crop disease detection",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS.split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(dashboard.router, prefix=f"{settings.API_PREFIX}/dashboard", tags=["dashboard"])
app.include_router(sensors.router, prefix=f"{settings.API_PREFIX}/sensors", tags=["sensors"])
app.include_router(pump.router, prefix=f"{settings.API_PREFIX}/pump", tags=["pump"])
app.include_router(irrigation.router, prefix=f"{settings.API_PREFIX}/irrigation", tags=["irrigation"])
app.include_router(crop.router, prefix=f"{settings.API_PREFIX}/crop", tags=["crop"])
app.include_router(analytics.router, prefix=f"{settings.API_PREFIX}/analytics", tags=["analytics"])
app.include_router(ingest.router, prefix=f"{settings.API_PREFIX}/ingest", tags=["ingest"])
app.include_router(websocket.router, tags=["websocket"])


@app.get("/health")
def health():
    return {"status": "ok"}
