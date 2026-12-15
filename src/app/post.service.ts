import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, map, tap } from 'rxjs';
import { AuthService } from './auth.service';
import { Contractor, ContractorPost, PostPayload, postToContractor } from './models';

@Injectable({ providedIn: 'root' })
export class PostService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly apiUrl = 'http://localhost:8080/api/posts';
  private readonly postsSignal = signal<ContractorPost[]>([]);

  readonly posts = this.postsSignal.asReadonly();

  loadAll(): Observable<Contractor[]> {
    return this.http.get<ContractorPost[]>(this.apiUrl).pipe(
      tap((posts) => this.postsSignal.set(posts)),
      map((posts) => posts.map(postToContractor)),
    );
  }

  getBySlug(slug: string): Observable<Contractor> {
    return this.http
      .get<ContractorPost>(`${this.apiUrl}/${encodeURIComponent(slug)}`)
      .pipe(map(postToContractor));
  }

  uploadImage(file: File): Observable<{ url: string }> {
    const body = new FormData();
    body.append('file', file);
    return this.http.post<{ url: string }>('http://localhost:8080/api/uploads', body, {
      headers: this.auth.adminHeaders(),
    });
  }

  submit(payload: PostPayload): Observable<ContractorPost> {
    return this.http.post<ContractorPost>(`${this.apiUrl}/submit`, payload, {
      headers: this.auth.adminHeaders(),
    });
  }

  create(payload: PostPayload): Observable<ContractorPost> {
    return this.http.post<ContractorPost>(this.apiUrl, payload, {
      headers: this.auth.adminHeaders(),
    });
  }

  update(id: number, payload: PostPayload): Observable<ContractorPost> {
    return this.http.put<ContractorPost>(`${this.apiUrl}/${id}`, payload, {
      headers: this.auth.adminHeaders(),
    });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`, { headers: this.auth.adminHeaders() });
  }

  adminList(): Observable<ContractorPost[]> {
    return this.http.get<ContractorPost[]>(`${this.apiUrl}/admin/all`, {
      headers: this.auth.adminHeaders(),
    });
  }

  listPending(): Observable<ContractorPost[]> {
    return this.http.get<ContractorPost[]>(`${this.apiUrl}/admin/pending`, {
      headers: this.auth.adminHeaders(),
    });
  }

  approve(id: number): Observable<ContractorPost> {
    return this.http.put<ContractorPost>(
      `${this.apiUrl}/${id}/approve`,
      {},
      { headers: this.auth.adminHeaders() },
    );
  }

  reject(id: number): Observable<ContractorPost> {
    return this.http.put<ContractorPost>(
      `${this.apiUrl}/${id}/reject`,
      {},
      { headers: this.auth.adminHeaders() },
    );
  }
}
