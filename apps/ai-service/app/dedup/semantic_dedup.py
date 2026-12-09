"""FR-AI-04: lightweight semantic similarity (token Jaccard)."""

from __future__ import annotations

import re


def _tokens(text: str) -> set[str]:
    return {t for t in re.findall(r"[\w\u0d80-\u0dff\u0b80-\u0bff]+", (text or "").lower()) if len(t) > 2}


def similarity(a: str, b: str) -> float:
    ta, tb = _tokens(a), _tokens(b)
    if not ta or not tb:
        return 0.0
    return len(ta & tb) / len(ta | tb)


def find_similar(query: str, candidates: list[dict], threshold: float = 0.35) -> list[dict]:
    ranked = []
    for item in candidates:
        score = similarity(query, item.get("text", ""))
        if score >= threshold:
            ranked.append({**item, "similarity": round(score, 3)})
    ranked.sort(key=lambda x: x["similarity"], reverse=True)
    return ranked
