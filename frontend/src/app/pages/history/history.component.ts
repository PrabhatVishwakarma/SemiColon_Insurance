import { Component, inject } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { HistoryService } from '../../services/history.service';

@Component({
  selector: 'app-history',
  standalone: true,
  imports: [CommonModule, DatePipe],
  templateUrl: './history.component.html',
  styleUrl: './history.component.scss',
  host: { class: 'page-host' },
})
export class HistoryComponent {
  private readonly historyService = inject(HistoryService);
  private readonly router = inject(Router);
  readonly sessions = this.historyService.sessions;

  openSession(id: string): void {
    this.historyService.setActive(id);
    this.router.navigate(['/chat'], { queryParams: { session: id } });
  }

  deleteSession(id: string, event: Event): void {
    event.stopPropagation();
    this.historyService.deleteSession(id);
  }
}
