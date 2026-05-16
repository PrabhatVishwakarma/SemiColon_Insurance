import { Injectable, signal } from '@angular/core';
import {
  AppSettings,
  DEFAULT_ASSISTANT_DESCRIPTION,
  DEFAULT_ASSISTANT_NAME,
} from '../models/chat.model';

const STORAGE_KEY = 'semicolon_settings';

const DEFAULT: AppSettings = {
  theme: 'light',
  responseLength: 'medium',
  assistantName: DEFAULT_ASSISTANT_NAME,
  assistantDescription: DEFAULT_ASSISTANT_DESCRIPTION,
};

@Injectable({ providedIn: 'root' })
export class SettingsService {
  readonly settings = signal<AppSettings>(this.load());

  constructor() {
    this.applyTheme(this.settings().theme);
  }

  get(): AppSettings {
    return this.settings();
  }

  update(partial: Partial<AppSettings>): void {
    const next = { ...this.settings(), ...partial };
    this.settings.set(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    if (partial.theme !== undefined) {
      this.applyTheme(next.theme);
    }
  }

  resetAssistantConfig(): void {
    this.update({
      assistantName: DEFAULT_ASSISTANT_NAME,
      assistantDescription: DEFAULT_ASSISTANT_DESCRIPTION,
    });
  }

  private applyTheme(theme: 'light' | 'dark'): void {
    document.body.classList.toggle('theme-dark', theme === 'dark');
  }

  private load(): AppSettings {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AppSettings>;
        return {
          ...DEFAULT,
          ...parsed,
          assistantName: parsed.assistantName || DEFAULT.assistantName,
          assistantDescription: parsed.assistantDescription || DEFAULT.assistantDescription,
        };
      }
    } catch {
      /* ignore */
    }
    return { ...DEFAULT };
  }
}
