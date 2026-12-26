"""Keep reviewed source qualifications when regenerating atlas datasets."""
import json
from pathlib import Path

def apply_reconciliation_notes(filename, dataset):
    manifest = Path(__file__).resolve().parents[1] / "audits/crop-reconciliation-2026-12-26.json"
    notes = json.loads(manifest.read_text(encoding="utf-8"))["notesByDataset"].get(filename, [])
    if not notes:
        return
    existing = dataset.setdefault("qualityNotes", [])
    for note in notes:
        if note not in existing:
            existing.append(note)
