from app.classifiers.hazard_classifier import classify_text
from app.classifiers.victim_ner import extract_victims


def test_flood_english():
    result = classify_text("Urgent flood, water rising, people trapped")
    assert result["category"] == "FLOOD"
    assert result["urgency"] >= 0.5


def test_landslide_sinhala_keyword():
    result = classify_text("කන්ද කඩා වී ඇත near the village")
    assert result["category"] == "LANDSLIDE"


def test_victim_ner_no_double_count():
    result = extract_victims("Six people upstairs, two children, one injured")
    assert result["total_people"] == 6
    assert result["children"] == 2
    assert result["injured"] == 1
