import { Injectable, signal } from '@angular/core';
import { ConversationSession, ChatMessage } from '../models/chat.model';

const STORAGE_KEY = 'semicolon_history';

@Injectable({ providedIn: 'root' })
export class HistoryService {
  readonly sessions = signal<ConversationSession[]>(this.load());
  readonly activeId = signal<string | null>(null);

  getById(id: string): ConversationSession | undefined {
    return this.sessions().find((s) => s.id === id);
  }

  createSession(firstMessage: string): ConversationSession {
    const session: ConversationSession = {
      id: crypto.randomUUID(),
      title: this.truncateTitle(firstMessage),
      messages: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.sessions.update((list) => [session, ...list]);
    this.activeId.set(session.id);
    this.persist();
    return session;
  }

  saveMessages(sessionId: string, messages: ChatMessage[]): void {
    const firstUser = messages.find((m) => m.role === 'user');
    this.sessions.update((list) =>
      list.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              messages: messages.map((m) => ({ ...m, timestamp: new Date(m.timestamp) })),
              updatedAt: new Date().toISOString(),
              title: firstUser ? this.truncateTitle(firstUser.content) : s.title,
            }
          : s
      )
    );
    this.persist();
  }

  deleteSession(id: string): void {
    this.sessions.update((list) => list.filter((s) => s.id !== id));
    if (this.activeId() === id) this.activeId.set(null);
    this.persist();
  }

  clearAll(): void {
    this.sessions.set([]);
    this.activeId.set(null);
    this.persist();
  }

  setActive(id: string | null): void {
    this.activeId.set(id);
  }

  private truncateTitle(text: string): string {
    const t = text.trim();
    return t.length > 60 ? t.slice(0, 60) + '…' : t;
  }

  private load(): ConversationSession[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed: ConversationSession[] = JSON.parse(raw);
      return parsed.map((s) => ({
        ...s,
        messages: (s.messages || []).map((m) => ({
          ...m,
          timestamp: new Date(m.timestamp as unknown as string),
        })),
      }));
    } catch {
      return [];
    }
  }

  private persist(): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.sessions()));
  }
}
