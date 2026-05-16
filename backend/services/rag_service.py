"""
Local RAG without external vector DB — chunks + TF-IDF style scoring stored on disk.
Confidential: files in backend/uploads/, index in backend/data/rag_index/
"""

import json
import math
import re
from collections import Counter
from pathlib import Path
from typing import Any

from config import UPLOAD_DIR
from services.text_extractor import extract_text

INDEX_DIR = Path(__file__).resolve().parent.parent / "data" / "rag_index"
CHUNKS_FILE = INDEX_DIR / "chunks.jsonl"

CHUNK_SIZE = 900
CHUNK_OVERLAP = 150
STOP_WORDS = {
    "a", "an", "the", "is", "are", "was", "were", "what", "when", "where", "who",
    "how", "why", "of", "for", "to", "in", "on", "at", "and", "or", "it", "this",
    "that", "with", "from", "be", "by", "as", "do", "does", "did", "can", "could",
}


def _ensure_index_dir() -> None:
    INDEX_DIR.mkdir(parents=True, exist_ok=True)
    if not CHUNKS_FILE.exists():
        CHUNKS_FILE.write_text("", encoding="utf-8")


def _tokenize(text: str) -> list[str]:
    return [
        t
        for t in re.findall(r"[a-z0-9]+", text.lower())
        if t not in STOP_WORDS and len(t) > 2
    ]


def _chunk_text(text: str) -> list[str]:
    text = re.sub(r"\s+", " ", text).strip()
    if not text:
        return []
    chunks: list[str] = []
    start = 0
    while start < len(text):
        end = start + CHUNK_SIZE
        piece = text[start:end].strip()
        if piece:
            chunks.append(piece)
        if end >= len(text):
            break
        start = max(0, end - CHUNK_OVERLAP)
    return chunks


def _load_chunks() -> list[dict[str, Any]]:
    _ensure_index_dir()
    rows: list[dict[str, Any]] = []
    if not CHUNKS_FILE.exists():
        return rows
    with open(CHUNKS_FILE, encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line:
                rows.append(json.loads(line))
    return rows


def _save_chunks(chunks: list[dict[str, Any]]) -> None:
    _ensure_index_dir()
    with open(CHUNKS_FILE, "w", encoding="utf-8") as f:
        for row in chunks:
            f.write(json.dumps(row, ensure_ascii=False) + "\n")


def _score(query_tokens: list[str], doc_tokens: list[str], df: Counter, n_docs: int) -> float:
    if not query_tokens or not doc_tokens:
        return 0.0
    q_counts = Counter(query_tokens)
    d_counts = Counter(doc_tokens)
    score = 0.0
    for term, qf in q_counts.items():
        if term not in d_counts:
            continue
        tf = d_counts[term]
        idf = math.log((n_docs + 1) / (df.get(term, 0) + 1)) + 1
        score += (tf / len(doc_tokens)) * idf * qf
    return score


def ingest_file(doc_id: str, file_path: Path, doc_name: str) -> int:
    delete_document_chunks(doc_id)
    raw = extract_text(file_path)
    pieces = _chunk_text(raw)
    if not pieces:
        return 0

    existing = _load_chunks()
    for i, content in enumerate(pieces):
        existing.append(
            {
                "id": f"{doc_id}_{i}",
                "doc_id": doc_id,
                "doc_name": doc_name,
                "chunk_index": i,
                "source_path": f"/uploads/{file_path.name}",
                "content": content,
            }
        )
    _save_chunks(existing)
    return len(pieces)


def delete_document_chunks(doc_id: str) -> None:
    chunks = [c for c in _load_chunks() if c.get("doc_id") != doc_id]
    _save_chunks(chunks)


def rag_search(query: str, limit: int = 6) -> list[dict[str, Any]]:
    chunks = _load_chunks()
    if not chunks:
        return []

    query_tokens = _tokenize(query)
    if not query_tokens:
        return []

    all_tokens = [_tokenize(c["content"]) for c in chunks]
    df: Counter = Counter()
    for tokens in all_tokens:
        df.update(set(tokens))
    n_docs = max(len(chunks), 1)

    scored: list[tuple[float, dict[str, Any]]] = []
    for chunk, tokens in zip(chunks, all_tokens):
        s = _score(query_tokens, tokens, df, n_docs)
        if s > 0.05:
            scored.append((s, chunk))

    scored.sort(key=lambda x: x[0], reverse=True)
    results: list[dict[str, Any]] = []
    for s, chunk in scored[:limit]:
        content = chunk["content"]
        results.append(
            {
                "id": chunk["id"],
                "doc_id": chunk["doc_id"],
                "title": chunk["doc_name"],
                "version": "",
                "source_path": chunk.get("source_path", ""),
                "content": content,
                "excerpt": content[:220] + ("…" if len(content) > 220 else ""),
                "score": round(s, 3),
            }
        )
    return results


def build_rag_context(chunks: list[dict[str, Any]]) -> str:
    if not chunks:
        return (
            "No relevant content found in uploaded company documents. "
            "Ask the user to upload policies via the Documents page."
        )
    blocks = []
    for c in chunks:
        blocks.append(
            f"[{c['id']}] {c['title']}\n"
            f"Source: {c.get('source_path', 'company upload')}\n"
            f"{c['content']}"
        )
    return "\n\n---\n\n".join(blocks)


def format_rag_citations(chunks: list[dict[str, Any]]) -> list[dict[str, str]]:
    seen: set[str] = set()
    out: list[dict[str, str]] = []
    for c in chunks:
        key = c.get("doc_id", c["id"])
        if key in seen:
            continue
        seen.add(key)
        out.append(
            {
                "id": c["id"],
                "title": c["title"],
                "version": "",
                "source_path": c.get("source_path", ""),
                "excerpt": c.get("excerpt", ""),
            }
        )
    return out


def get_stats() -> dict[str, Any]:
    chunks = _load_chunks()
    doc_ids = {c["doc_id"] for c in chunks}
    return {
        "indexed_chunks": len(chunks),
        "documents": len(doc_ids),
        "storage": "local-json",
    }
