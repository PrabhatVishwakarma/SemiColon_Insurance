import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ToastService } from './services/toast.service';

interface NavItem {
  path: string;
  label: string;
  icon: string;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent {
  readonly toast = inject(ToastService);

  readonly navItems: NavItem[] = [
    { path: '/chat', label: 'Chat', icon: 'chat' },
    { path: '/documents', label: 'Documents', icon: 'doc' },
    { path: '/history', label: 'History', icon: 'history' },
    { path: '/about', label: 'About', icon: 'about' },
    { path: '/settings', label: 'Settings', icon: 'settings' },
  ];
}
