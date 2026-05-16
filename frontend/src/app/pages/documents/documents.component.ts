import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DocumentService } from '../../services/document.service';
import { DocumentItem } from '../../models/chat.model';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-documents',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './documents.component.html',
  styleUrl: './documents.component.scss',
  host: { class: 'page-host' },
})
export class DocumentsComponent implements OnInit {
  private readonly documentService = inject(DocumentService);
  private readonly toast = inject(ToastService);

  documents = signal<DocumentItem[]>([]);
  loading = signal(true);
  uploading = signal(false);
  errorMsg = signal<string | null>(null);
  searchQuery = '';
  typeFilter = 'ALL';
  uploadCategory = 'general';

  readonly typeOptions = ['ALL', 'PDF', 'DOCX', 'TXT'];
  readonly categoryOptions = [
    'general',
    'underwriting',
    'claims',
    'legal',
    'compliance',
    'operations',
    'regulatory',
  ];

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.errorMsg.set(null);
    this.documentService.list(this.searchQuery, this.typeFilter).subscribe({
      next: (docs) => {
        this.documents.set(docs);
        this.loading.set(false);
      },
      error: () => {
        this.documents.set([]);
        this.loading.set(false);
        this.errorMsg.set('Cannot load documents — start Flask backend on port 5000');
      },
    });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    this.uploading.set(true);
    this.documentService.upload(file, this.uploadCategory).subscribe({
      next: (res) => {
        this.toast.show(`Indexed ${res.chunks_indexed} sections from ${res.document.name}`);
        this.uploading.set(false);
        input.value = '';
        this.load();
      },
      error: (err) => {
        this.uploading.set(false);
        this.toast.show(err?.error?.detail || err?.error?.error || 'Upload failed');
      },
    });
  }

  deleteDoc(doc: DocumentItem, event: Event): void {
    event.stopPropagation();
    if (!confirm(`Remove "${doc.name}" from the knowledge base?`)) return;

    this.documentService.delete(doc.id).subscribe({
      next: () => {
        this.toast.show('Document removed');
        this.load();
      },
      error: () => this.toast.show('Could not delete document'),
    });
  }

  onSearch(): void {
    this.load();
  }

  onFilterChange(): void {
    this.load();
  }
}
