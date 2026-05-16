import json
import re
from pathlib import Path
from typing import Any

DATA_PATH = Path(__file__).resolve().parent.parent / "data" / "policies.json"

STOP_WORDS = {
    "a", "an", "the", "is", "are", "was", "were", "what", "when", "where", "who",
    "how", "why", "of", "for", "to", "in", "on", "at", "and", "or", "it", "this",
    "that", "with", "from", "be", "by", "as", "do", "does", "did", "can", "could",
    "would", "should", "about", "current", "currecnt", "please", "tell", "me",
}

MIN_RELEVANCE = 0.15


def _load_policies() -> list[dict[str, Any]]:
    with open(DATA_PATH, encoding="utf-8") as f:
        return json.load(f)


def _tokenize(text: str) -> set[str]:
    tokens = set(re.findall(r"[a-z0-9]+", text.lower()))
    return {t for t in tokens if t not in STOP_WORDS and len(t) > 2}


def search_policies(query: str, limit: int = 5) -> list[dict[str, Any]]:
    """Keyword relevance search — returns only policies above relevance threshold."""
    policies = _load_policies()
    query_tokens = _tokenize(query)
    if not query_tokens:
        return []

    scored: list[tuple[float, dict[str, Any]]] = []
    for policy in policies:
        blob = " ".join(
            [
                policy.get("title", ""),
                policy.get("category", ""),
                policy.get("content", ""),
                policy.get("id", ""),
            ]
        ).lower()
        doc_tokens = _tokenize(blob)
        if not doc_tokens:
            continue
        overlap = query_tokens & doc_tokens
        if not overlap:
            continue
        score = len(overlap) / len(query_tokens)
        if score >= MIN_RELEVANCE:
            scored.append((score, policy))

    scored.sort(key=lambda x: x[0], reverse=True)
    results = [p for _, p in scored[:limit]]

    # Prefer current versions: drop superseded if newer version is in results
    result_ids = {p["id"] for p in results}
    return [p for p in results if not p.get("superseded_by") or p.get("superseded_by") not in result_ids]


def detect_conflicts(relevant: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Flag superseded or duplicate policy pairs in the result set."""
    if not relevant:
        return []

    # RAG chunks use doc_name not policy title versioning — skip unless policy metadata exists
    if relevant and "doc_id" in relevant[0]:
        return []

    alerts: list[dict[str, Any]] = []
    by_title_prefix: dict[str, list[dict[str, Any]]] = {}

    for policy in relevant:
        title = policy.get("title", "")
        key = title.split("–")[0].strip() if "–" in title else title
        by_title_prefix.setdefault(key, []).append(policy)

    for group in by_title_prefix.values():
        if len(group) < 2:
            continue
        versions = sorted(group, key=lambda p: p.get("effective_date", ""), reverse=True)
        current = versions[0]
        for older in versions[1:]:
            if older.get("superseded_by") == current.get("id"):
                alerts.append(
                    {
                        "type": "outdated",
                        "message": f"'{older['title']}' (v{older.get('version')}) is superseded by '{current['title']}' (v{current.get('version')}).",
                        "policy_ids": [older["id"], current["id"]],
                    }
                )

    seen = set()
    unique: list[dict[str, Any]] = []
    for alert in alerts:
        if alert["message"] not in seen:
            seen.add(alert["message"])
            unique.append(alert)
    return unique


def build_context(relevant: list[dict[str, Any]]) -> str:
    if not relevant:
        return "No matching policy documents were found in the knowledge base for this question."
    blocks = []
    for p in relevant:
        blocks.append(
            f"[{p['id']}] {p['title']} (v{p.get('version', '?')}, effective {p.get('effective_date', 'N/A')})\n"
            f"Source: {p.get('source_path', 'N/A')}\n"
            f"{p['content']}"
        )
    return "\n\n---\n\n".join(blocks)


def format_citations(relevant: list[dict[str, Any]]) -> list[dict[str, str]]:
    return [
        {
            "id": p["id"],
            "title": p["title"],
            "version": p.get("version", ""),
            "source_path": p.get("source_path", ""),
            "excerpt": (p.get("content", "")[:200] + "...")
            if len(p.get("content", "")) > 200
            else p.get("content", ""),
        }
        for p in relevant
    ]
