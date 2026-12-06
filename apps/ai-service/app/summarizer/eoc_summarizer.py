"""FR-AI-05: three-line EOC situational summary."""

from __future__ import annotations


def summarize(updates: list[str], place: str | None = None) -> dict:
    lines = [u.strip() for u in updates if u and u.strip()]
    if not lines:
        return {"summary": ["No updates yet.", "Awaiting field reports.", "Monitor live map."], "engine": "rule-v1"}
    head = lines[0][:160]
    mid = lines[len(lines) // 2][:160] if len(lines) > 1 else "Additional corroboration pending."
    tail = f"Location focus: {place}." if place else (lines[-1][:160] if len(lines) > 2 else "EOC to confirm access routes.")
    return {"summary": [head, mid, tail], "engine": "rule-v1"}
