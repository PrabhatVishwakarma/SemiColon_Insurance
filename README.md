# SemiColon — Regulatory & Policy Knowledge Assistant

## Problem statement

Insurance regulations, underwriting rules, claims policies, and internal SOPs are often distributed across multiple systems and documents, making it difficult for teams to access accurate and up-to-date information quickly. This fragmented knowledge environment leads to inconsistent responses, operational delays, and increased compliance risk.

## Proposed solution

An **AI-powered Regulatory & Policy Knowledge Assistant** that:

- Understands natural language queries from underwriting, claims, legal, and operations teams
- Searches across internal policy documents, regulatory guidelines, and SOP repositories
- Provides accurate, context-aware responses with precise source citations
- Detects conflicting, outdated, or duplicate policies and highlights them proactively
- Enables faster access to institutional knowledge through a centralized intelligence layer

## Business value

| Benefit | Outcome |
|---------|---------|
| **Reduced compliance risk** | Latest regulatory and policy information; fewer violations |
| **Faster decision-making** | Instant answers for underwriting, claims, servicing, approvals |
| **Lower training costs** | New hires productive faster with guided responses |
| **Improved audit readiness** | Citation-backed, traceable answers |
| **Cross-functional enablement** | One platform for all teams |

## Tech stack

- **Frontend:** Angular 19 (SCSS)
- **Backend:** Flask (Python)
- **AI:** OpenAI-compatible API (e.g. Groq, company gateway)

## Quick start

### Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
# Edit .env with AI_GATEWAY_URL, AI_API_KEY, AI_MODEL
python app.py
```

API: http://localhost:5000

### Frontend

```powershell
cd frontend
npm install
npm start
```

App: **http://localhost:4200** (use this URL — not port 5000)

## Features implemented

| Requirement | Implementation |
|-------------|----------------|
| Natural language Q&A | Chat page + Groq/company AI |
| Document search | Documents page + `/api/documents` |
| Source citations | Shown under each AI response |
| Policy conflict alerts | Superseded/outdated detection |
| Team customization | Settings → assistant description (system prompt) |
| Conversation history | History page (local storage) |

## API

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/health` | Health check |
| GET | `/api/documents` | List documents (`?q=`, `?type=`) |
| GET | `/api/policies` | List knowledge-base policies |
| POST | `/api/chat` | Chat with citations and conflicts |

## Production next steps

- Connect SharePoint / S3 / vector DB for real document ingestion
- SSO authentication
- Replace `policies.json` with embedding-based RAG
- Deploy behind corporate gateway
