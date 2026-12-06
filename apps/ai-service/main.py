from fastapi import FastAPI

from app.routers.classify import router as classify_router
from app.routers.dedup import router as dedup_router
from app.routers.forecast import router as forecast_router
from app.routers.summarize import router as summarize_router
from app.routers.transcribe import router as transcribe_router

app = FastAPI(title="FloodBlast AI Service", version="0.2.0")
app.include_router(classify_router)
app.include_router(transcribe_router)
app.include_router(dedup_router)
app.include_router(summarize_router)
app.include_router(forecast_router)


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}
