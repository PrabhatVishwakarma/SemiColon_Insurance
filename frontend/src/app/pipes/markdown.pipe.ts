import { Pipe, PipeTransform } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

@Pipe({ name: 'markdown', standalone: true })
export class MarkdownPipe implements PipeTransform {
  constructor(private sanitizer: DomSanitizer) {}

  transform(value: string): SafeHtml {
    if (!value) return '';

    const lines = value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .split('\n');

    const htmlParts: string[] = [];
    let listItems: string[] = [];

    const flushList = () => {
      if (listItems.length) {
        htmlParts.push('<ol>' + listItems.map((li) => `<li>${li}</li>`).join('') + '</ol>');
        listItems = [];
      }
    };

    for (const line of lines) {
      const numbered = line.match(/^\d+\.\s+(.+)$/);
      if (numbered) {
        listItems.push(numbered[1].replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>'));
        continue;
      }

      flushList();

      let processed = line
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

      if (processed.match(/^### /)) {
        htmlParts.push(`<h4>${processed.slice(4)}</h4>`);
      } else if (processed.match(/^## /)) {
        htmlParts.push(`<h3>${processed.slice(3)}</h3>`);
      } else if (processed.match(/^# /)) {
        htmlParts.push(`<h2>${processed.slice(2)}</h2>`);
      } else if (processed.trim()) {
        htmlParts.push(`<p>${processed}</p>`);
      } else {
        htmlParts.push('<br>');
      }
    }

    flushList();
    return this.sanitizer.bypassSecurityTrustHtml(htmlParts.join(''));
  }
}
