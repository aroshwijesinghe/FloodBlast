"""FR-AI-03: Whisper STT with MOCK fallback when openai-whisper is unavailable."""

from __future__ import annotations

from app.stt.language_detector import detect_language


def transcribe(media_url: str, language_hint: str | None = None) -> dict:
    try:
        import whisper  # type: ignore

        model = whisper.load_model("tiny")
        # Real deployments download media_url to a temp path first.
        result = model.transcribe(media_url, language=language_hint)
        return {
            "transcript": result.get("text", "").strip(),
            "language": result.get("language") or language_hint or "unknown",
            "engine": "whisper-tiny",
            "media_url": media_url,
        }
    except Exception as exc:  # noqa: BLE001 — intentional soft fallback
        lang = language_hint or detect_language("")
        return {
            "transcript": "[MOCK transcript] Voice note received; Whisper unavailable in this environment.",
            "language": lang,
            "engine": "mock-stt",
            "media_url": media_url,
            "warning": str(exc),
        }
