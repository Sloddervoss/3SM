from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers.auth import router as auth_router
from app.routers.routes import (
    championships_router,
    drivers_router,
    races_router,
    seasons_router,
    standings_router,
    upload_router,
)

app = FastAPI(
    title="3 Stripe Motorsport Portal API",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(championships_router)
app.include_router(seasons_router)
app.include_router(drivers_router)
app.include_router(races_router)
app.include_router(standings_router)
app.include_router(upload_router)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "3SM Portal API"}
