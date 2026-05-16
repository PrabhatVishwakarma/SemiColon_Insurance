import requests
from config import Config
from services.knowledge_service import build_context

BASE_RULES = """
Rules:
- Answer ONLY using the provided policy context when answering policy questions.
- If the context does not contain the answer, say so clearly.
- Always cite sources using [POLICY-ID] format from the context when applicable.
- If policies conflict or one is superseded, mention it and recommend the current version.
- Be concise, professional, and audit-ready in tone.
- Never invent policy numbers, dates, or regulatory requirements."""


def build_system_prompt(assistant_description: str, assistant_name: str) -> str:
    desc = (assistant_description or "").strip()
    name = (assistant_name or "Knowledge Assistant").strip()
    if desc:
        return f"You are {name}.\n\n{desc}\n{BASE_RULES}"
    return f"""You are {name}, a Regulatory & Policy Knowledge Assistant for an insurance organization.
You help underwriting, claims, legal, compliance, and operations teams find accurate policy information.
{BASE_RULES}"""


def _max_tokens(response_length: str) -> int:
    return {"short": 256, "medium": 512, "long": 1024}.get(response_length, 512)


def call_ai_gateway(
    user_message: str,
    context: str,
    history: list[dict],
    response_length: str = "medium",
    assistant_description: str = "",
    assistant_name: str = "",
) -> str:
    config = Config()
    system_prompt = build_system_prompt(assistant_description, assistant_name)

    messages = [{"role": "system", "content": system_prompt}]
    messages.append(
        {
            "role": "system",
            "content": f"Relevant policy context:\n\n{context}",
        }
    )

    for turn in history[-6:]:
        role = turn.get("role", "user")
        if role in ("user", "assistant"):
            messages.append({"role": role, "content": turn.get("content", "")})

    messages.append({"role": "user", "content": user_message})

    headers = {
        "Authorization": f"Bearer {config.AI_API_KEY}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": config.AI_MODEL,
        "messages": messages,
        "temperature": 0.2,
        "max_tokens": _max_tokens(response_length),
    }

    response = requests.post(
        config.AI_GATEWAY_URL,
        headers=headers,
        json=payload,
        timeout=60,
    )
    response.raise_for_status()
    data = response.json()

    if "choices" in data and data["choices"]:
        return data["choices"][0]["message"]["content"].strip()

    if "output" in data:
        return str(data["output"]).strip()

    if "content" in data:
        return str(data["content"]).strip()

    return str(data)


def generate_mock_response(
    user_message: str,
    relevant: list,
    conflicts: list,
    assistant_description: str = "",
    assistant_name: str = "",
) -> str:
    """Fallback when company AI gateway is not configured."""
    name = assistant_name or "Knowledge Assistant"
    lines = [
        f"**{name}** (demo mode — configure AI gateway in `.env` for full AI responses)\n",
        f"**Your question:** {user_message}\n",
    ]

    if assistant_description.strip():
        lines.append(f"**Assistant purpose:** {assistant_description.strip()[:300]}…\n")

    if relevant:
        lines.append("**Relevant policies:**\n")
        for i, p in enumerate(relevant, 1):
            lines.append(
                f"{i}. [{p['id']}] **{p['title']}** (v{p.get('version')}) — {p.get('content', '')[:160]}…"
            )
    else:
        lines.append(
            "No matching policies were found in the knowledge base for this question. "
            "Try different keywords or upload the relevant policy document."
        )

    if conflicts:
        lines.append("\n**Policy alerts:**\n")
        for c in conflicts:
            lines.append(f"- {c['message']}")

    lines.append(
        "\n*Set `AI_GATEWAY_URL`, `AI_API_KEY`, and `AI_MODEL` in backend `.env` for live AI answers.*"
    )
    return "\n".join(lines)
