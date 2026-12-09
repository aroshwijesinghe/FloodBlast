from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.stt.whisper_transcriber import transcribe

router = APIRouter(tags=["transcribe"])


class TranscribePayload(BaseModel):
    media_url: str = Field(min_length=1)
    incident_id: str | None = None
    language_hint: str | None = None


@router.post("/transcribe")
def transcribe_voice(payload: TranscribePayload) -> dict:
    result = transcribe(payload.media_url, payload.language_hint)
    return {**result, "incident_id": payload.incident_id}
