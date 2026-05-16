import {
  Component,
  OnInit,
  OnDestroy,
  inject,
  signal,
  ElementRef,
  ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { ChatService } from '../../services/chat.service';
import { HistoryService } from '../../services/history.service';
import { SettingsService } from '../../services/settings.service';
import { ToastService } from '../../services/toast.service';
import { ChatMessage } from '../../models/chat.model';
import { MarkdownPipe } from '../../pipes/markdown.pipe';

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [CommonModule, FormsModule, MarkdownPipe],
  templateUrl: './chat.component.html',
  styleUrl: './chat.component.scss',
  host: {
    class: 'page-host',
  },
})
export class ChatComponent implements OnInit, OnDestroy {
  @ViewChild('scrollArea') scrollArea!: ElementRef<HTMLDivElement>;

  messages = signal<ChatMessage[]>([]);
  inputText = '';
  loading = signal(false);
  online = signal(false);
  backendError = signal<string | null>(null);

  private readonly settingsService = inject(SettingsService);
  private readonly chatService = inject(ChatService);
  private readonly historyService = inject(HistoryService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly settings = this.settingsService.settings;

  private sessionId: string | null = null;
  private routeSub?: Subscription;

  ngOnInit(): void {
    this.messages.set([this.welcomeMessage()]);
    this.checkHealth();

    this.routeSub = this.route.queryParams.subscribe((params) => {
      const sessionId = params['session'];
      if (sessionId) {
        const session = this.historyService.getById(sessionId);
        if (session?.messages?.length) {
          this.sessionId = session.id;
          this.historyService.setActive(session.id);
          this.messages.set([...session.messages]);
          this.scrollSoon();
          return;
        }
      }
      this.startFreshChat();
    });
  }

  ngOnDestroy(): void {
    this.routeSub?.unsubscribe();
  }

  checkHealth(): void {
    this.chatService.getHealth().subscribe({
      next: () => {
        this.online.set(true);
        this.backendError.set(null);
      },
      error: () => {
        this.online.set(false);
        this.backendError.set(
          'Backend is offline. Run: cd backend && .venv\\Scripts\\activate && python app.py'
        );
      },
    });
  }

  newChat(): void {
    this.historyService.setActive(null);
    this.sessionId = null;
    this.router.navigate(['/chat']);
    this.messages.set([this.welcomeMessage()]);
  }

  sendMessage(): void {
    const message = this.inputText.trim();
    if (!message || this.loading()) return;

    if (!this.sessionId) {
      const session = this.historyService.createSession(message);
      this.sessionId = session.id;
    }

    this.inputText = '';
    const userMsg: ChatMessage = { role: 'user', content: message, timestamp: new Date() };
    this.messages.update((m) => [...m, userMsg]);
    this.loading.set(true);
    this.scrollSoon();

    const settings = this.settingsService.get();
    const history = this.buildApiHistory();

    this.chatService
      .sendMessage({
        message,
        history,
        response_length: settings.responseLength,
        assistant_description: settings.assistantDescription,
        assistant_name: settings.assistantName,
      })
      .subscribe({
        next: (res) => {
          this.messages.update((m) => [
            ...m,
            {
              role: 'assistant',
              content: res.answer,
              citations: res.citations,
              conflicts: res.conflicts,
              demoMode: res.demo_mode,
              timestamp: new Date(),
              feedback: null,
            },
          ]);
          this.persist();
          this.loading.set(false);
          this.online.set(true);
          this.scrollSoon();
        },
        error: (err) => {
          const detail =
            err?.status === 0
              ? 'Cannot connect to backend at http://localhost:5000'
              : err?.error?.detail || err?.message || 'Unknown error';
          this.messages.update((m) => [
            ...m,
            {
              role: 'assistant',
              content: `Sorry, I could not reach the knowledge service.\n\nError: ${detail}`,
              timestamp: new Date(),
            },
          ]);
          this.persist();
          this.loading.set(false);
          this.scrollSoon();
        },
      });
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendMessage();
    }
  }

  setFeedback(index: number, feedback: 'up' | 'down'): void {
    this.messages.update((msgs) =>
      msgs.map((m, i) =>
        i === index ? { ...m, feedback: m.feedback === feedback ? null : feedback } : m
      )
    );
    this.persist();
    this.toast.show('Feedback saved');
  }

  async copyMessage(content: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(content);
      this.toast.show('Copied to clipboard');
    } catch {
      this.toast.show('Could not copy');
    }
  }

  startVoiceInput(): void {
    this.toast.show('Voice input: type your question in the box below');
  }

  private startFreshChat(): void {
    this.sessionId = this.historyService.activeId();
    const active = this.sessionId ? this.historyService.getById(this.sessionId) : null;
    this.messages.set(
      active?.messages?.length ? [...active.messages] : [this.welcomeMessage()]
    );
  }

  private buildApiHistory(): { role: string; content: string }[] {
    const msgs = this.messages().filter((m) => m.role === 'user' || m.role === 'assistant');
    const start = msgs.length && msgs[0].role === 'assistant' ? 1 : 0;
    return msgs.slice(start, -1).slice(-10).map((m) => ({ role: m.role, content: m.content }));
  }

  private welcomeMessage(): ChatMessage {
    const name = this.settingsService.get().assistantName;
    return {
      role: 'assistant',
      content: `Hello! I am ${name}. How can I help you today?`,
      timestamp: new Date(),
    };
  }

  private persist(): void {
    if (this.sessionId) {
      this.historyService.saveMessages(this.sessionId, this.messages());
    }
  }

  private scrollSoon(): void {
    setTimeout(() => {
      const el = this.scrollArea?.nativeElement;
      if (el) el.scrollTop = el.scrollHeight;
    }, 50);
  }
}
