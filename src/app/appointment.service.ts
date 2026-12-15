import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { AuthService } from './auth.service';
import { AppointmentBooking, BookAppointmentPayload } from './models';

@Injectable({ providedIn: 'root' })
export class AppointmentService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly apiUrl = 'http://localhost:8080/api/appointments';

  bookedTimes(slug: string, date: string): Observable<string[]> {
    return this.http
      .get<{ bookedTimes: string[] }>(
        `${this.apiUrl}/contractor/${encodeURIComponent(slug)}/slots`,
        { params: { date } },
      )
      .pipe(map((response) => response.bookedTimes ?? []));
  }

  book(payload: BookAppointmentPayload): Observable<AppointmentBooking> {
    return this.http.post<AppointmentBooking>(this.apiUrl, payload, {
      headers: this.auth.adminHeaders(),
    });
  }

  mine(): Observable<AppointmentBooking[]> {
    return this.http.get<AppointmentBooking[]>(`${this.apiUrl}/mine`, {
      headers: this.auth.adminHeaders(),
    });
  }
}
