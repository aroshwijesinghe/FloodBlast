from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.dedup.semantic_dedup import find_similar

router = APIRouter(tags=["dedup"])


class Candidate(BaseModel):
    id: str
    text: str


class DedupPayload(BaseModel):
    text: str = Field(min_length=1)
    candidates: list[Candidate] = Field(default_factory=list)
    threshold: float = 0.35


@router.post("/dedup/similar")
def similar(payload: DedupPayload) -> dict:
    matches = find_similar(
        payload.text,
        [c.model_dump() for c in payload.candidates],
        threshold=payload.threshold,
    )
    return {"matches": matches}
