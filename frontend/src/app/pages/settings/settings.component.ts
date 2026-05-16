import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { SettingsService } from '../../services/settings.service';
import { HistoryService } from '../../services/history.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss',
  host: { class: 'page-host' },
})
export class SettingsComponent {
  private readonly settingsService = inject(SettingsService);
  private readonly historyService = inject(HistoryService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly settings = this.settingsService.settings;

  onThemeChange(value: string): void {
    this.settingsService.update({ theme: value as 'light' | 'dark' });
  }

  onResponseLengthChange(value: string): void {
    this.settingsService.update({
      responseLength: value as 'short' | 'medium' | 'long',
    });
  }

  onNameChange(value: string): void {
    this.settingsService.update({ assistantName: value });
  }

  onDescriptionChange(value: string): void {
    this.settingsService.update({ assistantDescription: value });
  }

  resetAssistant(): void {
    this.settingsService.resetAssistantConfig();
    this.toast.show('Assistant reset to default insurance configuration');
  }

  saveAndPreview(): void {
    this.toast.show('Assistant customization saved');
    this.router.navigate(['/chat']);
  }

  clearHistory(): void {
    if (confirm('Clear all conversation history? This cannot be undone.')) {
      this.historyService.clearAll();
      this.toast.show('Conversation history cleared');
    }
  }
}
