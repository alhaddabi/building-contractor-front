import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AuthService } from './auth.service';
import { AdminUserPayload, UserProfile } from './models';

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly apiUrl = 'http://localhost:8080/api/admin/users';

  listUsers(): Observable<UserProfile[]> {
    return this.http.get<UserProfile[]>(this.apiUrl, { headers: this.auth.adminHeaders() });
  }

  createUser(payload: AdminUserPayload): Observable<UserProfile> {
    return this.http.post<UserProfile>(this.apiUrl, payload, { headers: this.auth.adminHeaders() });
  }

  updateUser(id: number, payload: AdminUserPayload): Observable<UserProfile> {
    return this.http.put<UserProfile>(`${this.apiUrl}/${id}`, payload, {
      headers: this.auth.adminHeaders(),
    });
  }

  deleteUser(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`, { headers: this.auth.adminHeaders() });
  }
}
