import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import {
  AuthResponse,
  LoginPayload,
  RegisterPayload,
  UpdateProfilePayload,
  UserProfile,
} from './models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:8080/api/auth';
  private readonly storageKey = 'student-portal-user';
  private readonly currentUserSignal = signal<UserProfile | null>(this.readStoredUser());

  readonly currentUser = this.currentUserSignal.asReadonly();
  readonly isAdmin = computed(() => this.currentUserSignal()?.role === 'ADMIN');

  register(payload: RegisterPayload): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/register`, payload);
  }

  login(payload: LoginPayload): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, payload).pipe(
      tap((response) => this.saveUser(response.user)),
    );
  }

  updateProfile(payload: UpdateProfilePayload): Observable<AuthResponse> {
    return this.http.put<AuthResponse>(`${this.apiUrl}/profile`, payload).pipe(
      tap((response) => this.saveUser(response.user)),
    );
  }

  logout(): void {
    sessionStorage.removeItem(this.storageKey);
    this.currentUserSignal.set(null);
  }

  isLoggedIn(): boolean {
    return this.currentUserSignal() !== null;
  }

  adminHeaders(): Record<string, string> {
    const user = this.currentUserSignal();
    return user ? { 'X-User-Id': String(user.id) } : {};
  }

  private saveUser(user: UserProfile): void {
    const normalized: UserProfile = {
      ...user,
      role: user.role === 'ADMIN' ? 'ADMIN' : 'USER',
    };
    sessionStorage.setItem(this.storageKey, JSON.stringify(normalized));
    this.currentUserSignal.set(normalized);
  }

  private readStoredUser(): UserProfile | null {
    const raw = sessionStorage.getItem(this.storageKey);
    if (!raw) {
      return null;
    }
    try {
      const parsed = JSON.parse(raw) as UserProfile;
      return {
        ...parsed,
        role: parsed.role === 'ADMIN' ? 'ADMIN' : 'USER',
      };
    } catch {
      return null;
    }
  }
}
