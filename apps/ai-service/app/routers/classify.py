from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.classifiers.hazard_classifier import classify_text
from app.classifiers.victim_ner import extract_victims

router = APIRouter(tags=["classify"])


class TextPayload(BaseModel):
    text: str = Field(min_length=1, max_length=8000)
    incident_id: str | None = None


@router.post("/classify/text")
def classify(payload: TextPayload) -> dict:
    result = classify_text(payload.text)
    return {**result, "incident_id": payload.incident_id}


@router.post("/classify/entities")
def entities(payload: TextPayload) -> dict:
    result = extract_victims(payload.text)
    return {**result, "incident_id": payload.incident_id}
