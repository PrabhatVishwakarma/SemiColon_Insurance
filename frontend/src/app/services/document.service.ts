import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { DocumentItem } from '../models/chat.model';

export interface UploadResponse {
  message: string;
  document: DocumentItem;
  chunks_indexed: number;
}

@Injectable({ providedIn: 'root' })
export class DocumentService {
  private readonly baseUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  list(query = '', type = 'ALL'): Observable<DocumentItem[]> {
    let params = new HttpParams();
    if (query) params = params.set('q', query);
    if (type && type !== 'ALL') params = params.set('type', type);
    return this.http.get<DocumentItem[]>(`${this.baseUrl}/documents`, { params });
  }

  upload(file: File, category: string): Observable<UploadResponse> {
    const form = new FormData();
    form.append('file', file);
    form.append('category', category);
    return this.http.post<UploadResponse>(`${this.baseUrl}/documents/upload`, form);
  }

  delete(docId: string): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.baseUrl}/documents/${docId}`);
  }
}
