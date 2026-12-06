from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.summarizer.eoc_summarizer import summarize

router = APIRouter(tags=["summarize"])


class SummarizePayload(BaseModel):
    updates: list[str] = Field(default_factory=list)
    place: str | None = None
    ticket_id: str | None = None


@router.post("/summarize")
def eoc_summary(payload: SummarizePayload) -> dict:
    result = summarize(payload.updates, payload.place)
    return {**result, "ticket_id": payload.ticket_id}
