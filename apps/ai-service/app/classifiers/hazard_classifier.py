"""FR-AI-01: rule-based hazard classification (Si/Ta/En keywords)."""

from __future__ import annotations

HAZARD_KEYWORDS: dict[str, list[str]] = {
    "FLOOD": ["flood", "flooded", "inundat", "ගංවතුර", "வெள்ளம்", "water rising", "submerged"],
    "LANDSLIDE": ["landslide", "mudslide", "කන්ද කඩා", "நிலச்சரிவு", "slope", "debris"],
    "BRIDGE_COLLAPSED": ["bridge collapse", "bridge collapsed", "පාලම කැඩී", "பாலம் இடி"],
    "BRIDGE_DAMAGED": ["bridge damage", "bridge cracked", "පාලමට හානි"],
    "ROAD_BROKEN": ["road broken", "road damage", "මාර්ගය කැඩී", "சாலை உடை"],
    "ROAD_BLOCKED": ["road blocked", "fallen tree", "rockfall", "මාර්ගය අවහිර", "மரங்கள் விழு"],
}

URGENCY_WORDS = ["urgent", "trapped", "sos", "injured", "help", "critical", "උදව්", "சிக்கிய"]


def classify_text(text: str) -> dict:
    lowered = (text or "").lower()
    scores: dict[str, int] = {}
    for category, words in HAZARD_KEYWORDS.items():
        scores[category] = sum(1 for w in words if w.lower() in lowered)
    best = max(scores, key=scores.get) if any(scores.values()) else "FLOOD"
    urgency = min(1.0, 0.35 + 0.15 * sum(1 for w in URGENCY_WORDS if w in lowered) + 0.1 * scores.get(best, 0))
    return {
        "category": best,
        "urgency": round(urgency, 2),
        "scores": scores,
        "engine": "rule-based-v1",
    }
