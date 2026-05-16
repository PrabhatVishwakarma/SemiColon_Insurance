export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  citations?: Citation[];
  conflicts?: PolicyConflict[];
  demoMode?: boolean;
  timestamp: Date;
  feedback?: 'up' | 'down' | null;
}

export interface Citation {
  id: string;
  title: string;
  version: string;
  source_path: string;
  excerpt: string;
}

export interface PolicyConflict {
  type: 'outdated' | 'duplicate';
  message: string;
  policy_ids: string[];
}

export interface ChatRequest {
  message: string;
  history: { role: string; content: string }[];
  response_length?: string;
  assistant_description?: string;
  assistant_name?: string;
}

export interface ChatResponse {
  answer: string;
  citations: Citation[];
  conflicts: PolicyConflict[];
  demo_mode: boolean;
  rag_chunks_used?: number;
}

export interface HealthResponse {
  status: string;
  ai_configured: boolean;
  model: string | null;
  rag?: { enabled: boolean; indexed_chunks: number; storage: string };
}

export interface ConversationSession {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface DocumentItem {
  id: string;
  name: string;
  type: string;
  updated: string;
  size: string;
  category: string;
  chunk_count?: number;
  status?: string;
  source?: string;
}

export interface AppSettings {
  theme: 'light' | 'dark';
  responseLength: 'short' | 'medium' | 'long';
  assistantName: string;
  assistantDescription: string;
}

export const DEFAULT_ASSISTANT_NAME = 'Insurance Regulatory & Policy Knowledge Agent';

export const DEFAULT_ASSISTANT_DESCRIPTION = `You are an AI-powered Regulatory & Policy Knowledge Assistant for an insurance organization.

Supported teams: underwriting, claims, legal, compliance, and operations.

Your responsibilities:
- Answer ONLY from the company document context provided (uploaded policies, regulations, SOPs)
- Never use outside knowledge for policy facts — if not in context, say it is not in uploaded documents
- Provide accurate, context-aware responses with precise citations in [CHUNK-ID] format
- Keep all company document content confidential in tone; do not repeat unnecessarily
- If the context does not contain the answer, tell the user to upload the relevant document

Keep responses professional and audit-ready.`;
