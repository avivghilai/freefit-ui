from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.api.v1 import gyms, categories, areas, health

app = FastAPI(
    title="Freefit API",
    description="API for Freefit gym locator application",
    version="0.1.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(health.router, tags=["health"])
app.include_router(gyms.router, prefix=settings.API_V1_PREFIX, tags=["gyms"])
app.include_router(categories.router, prefix=settings.API_V1_PREFIX, tags=["categories"])
app.include_router(areas.router, prefix=settings.API_V1_PREFIX, tags=["areas"])

@app.get("/")
def root():
    return {"message": "Freefit API", "version": "0.1.0"}

