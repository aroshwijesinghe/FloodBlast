"""Lightweight language hint for Si/Ta/En."""

from __future__ import annotations


def detect_language(text: str) -> str:
    if any("\u0d80" <= ch <= "\u0dff" for ch in text):
        return "si"
    if any("\u0b80" <= ch <= "\u0bff" for ch in text):
        return "ta"
    return "en"
