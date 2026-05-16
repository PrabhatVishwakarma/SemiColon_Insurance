import json
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from config import MANIFEST_PATH, UPLOAD_DIR


def _load_manifest() -> list[dict[str, Any]]:
    if not MANIFEST_PATH.exists():
        return []
    with open(MANIFEST_PATH, encoding="utf-8") as f:
        return json.load(f)


def _save_manifest(docs: list[dict[str, Any]]) -> None:
    MANIFEST_PATH.parent.mkdir(parents=True, exist_ok=True)
    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(docs, f, indent=2)


def list_documents(query: str = "", doc_type: str = "ALL") -> list[dict[str, Any]]:
    docs = _load_manifest()
    if query:
        q = query.lower()
        docs = [
            d
            for d in docs
            if q in d.get("name", "").lower() or q in d.get("category", "").lower()
        ]
    if doc_type and doc_type != "ALL":
        docs = [d for d in docs if d.get("type", "").upper() == doc_type.upper()]
    return sorted(docs, key=lambda d: d.get("updated", ""), reverse=True)


def get_document(doc_id: str) -> dict[str, Any] | None:
    return next((d for d in _load_manifest() if d["id"] == doc_id), None)


def add_document_record(
    filename: str,
    stored_name: str,
    file_type: str,
    size_bytes: int,
    category: str = "general",
    chunk_count: int = 0,
    doc_id: str | None = None,
) -> dict[str, Any]:
    doc = {
        "id": doc_id or str(uuid.uuid4()),
        "name": filename,
        "stored_name": stored_name,
        "type": file_type.upper().replace(".", ""),
        "updated": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
        "size": _format_size(size_bytes),
        "size_bytes": size_bytes,
        "category": category,
        "chunk_count": chunk_count,
        "status": "indexed",
        "source": "upload",
    }
    docs = _load_manifest()
    docs.insert(0, doc)
    _save_manifest(docs)
    return doc


def update_chunk_count(doc_id: str, chunk_count: int) -> None:
    docs = _load_manifest()
    for d in docs:
        if d["id"] == doc_id:
            d["chunk_count"] = chunk_count
            d["status"] = "indexed" if chunk_count > 0 else "empty"
    _save_manifest(docs)


def remove_document(doc_id: str) -> bool:
    docs = _load_manifest()
    target = next((d for d in docs if d["id"] == doc_id), None)
    if not target:
        return False
    file_path = UPLOAD_DIR / target.get("stored_name", "")
    if file_path.exists():
        file_path.unlink()
    _save_manifest([d for d in docs if d["id"] != doc_id])
    return True


def _format_size(num_bytes: int) -> str:
    if num_bytes < 1024:
        return f"{num_bytes} B"
    if num_bytes < 1024 * 1024:
        return f"{num_bytes / 1024:.1f} KB"
    return f"{num_bytes / (1024 * 1024):.1f} MB"
