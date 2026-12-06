"""FR-AI-02: extract headcounts without double-counting the total."""

from __future__ import annotations

import re

WORD_NUMBERS = {
    "one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6,
    "seven": 7, "eight": 8, "nine": 9, "ten": 10, "eleven": 11, "twelve": 12,
}


def _to_int(token: str) -> int | None:
    token = token.lower()
    if token.isdigit():
        return int(token)
    return WORD_NUMBERS.get(token)


def extract_victims(text: str) -> dict:
    t = text or ""
    total = None
    for pattern in [
        r"(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+people",
        r"(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+persons",
        r"පුද්ගලයින්\s*(\d+)",
    ]:
        m = re.search(pattern, t, re.I)
        if m:
            total = _to_int(m.group(1))
            break

    def subgroup(words: str) -> int:
        m = re.search(rf"(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+({words})", t, re.I)
        return _to_int(m.group(1)) if m else 0

    children = subgroup(r"children|kids|ළමයි|குழந்தை")
    elderly = subgroup(r"elderly|elders|වැඩිහිටි|முதியோர்")
    injured = subgroup(r"injured|wounded|තුවාල|காயம்")
    pregnant = subgroup(r"pregnant|ගර්භණී|கர்ப்பிணி")

    # Subgroups may overlap; total is authoritative when present
    return {
        "total_people": total,
        "children": children,
        "elderly": elderly,
        "injured": injured,
        "pregnant": pregnant,
        "notes": "Subgroup counts can overlap; do not sum subgroups into total.",
        "engine": "rule-based-v1",
    }
