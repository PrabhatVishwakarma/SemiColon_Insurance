import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-about',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './about.component.html',
  styleUrl: './about.component.scss',
  host: { class: 'page-host' },
})
export class AboutComponent {
  readonly problem =
    'Insurance regulations, underwriting rules, claims policies, and internal SOPs are often distributed across multiple systems and documents, making it difficult for teams to access accurate and up-to-date information quickly. This leads to inconsistent responses, operational delays, and increased compliance risk.';

  readonly solutionFeatures = [
    'Natural language queries for underwriting, claims, legal, compliance, and operations teams',
    'Search across policy documents, regulatory guidelines, and SOP repositories',
    'Context-aware answers with precise source citations',
    'Proactive detection of conflicting, outdated, or duplicate policies',
    'Centralized intelligence layer for institutional knowledge',
  ];

  readonly businessValue = [
    {
      title: 'Reduced compliance risk',
      text: 'Employees reference the latest regulatory and policy information, minimizing violations and operational errors.',
    },
    {
      title: 'Faster decision-making',
      text: 'Instant, reliable answers reduce delays in underwriting, claims, servicing, and approvals.',
    },
    {
      title: 'Lower training & onboarding costs',
      text: 'New employees become productive faster with guided, real-time knowledge access.',
    },
    {
      title: 'Improved audit readiness',
      text: 'Citation-backed responses improve traceability and documentation for audits.',
    },
    {
      title: 'Cross-functional enablement',
      text: 'One platform supports underwriting, claims, legal, compliance, and operations consistently.',
    },
  ];
}
