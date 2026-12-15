import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppointmentService } from '../appointment.service';
import { readApiError } from '../api-error';
import { AuthService } from '../auth.service';
import { AppointmentBooking } from '../models';
import { SiteHeader } from '../site-header/site-header';

@Component({
  selector: 'app-appointments',
  imports: [RouterLink, SiteHeader],
  templateUrl: './appointments.html',
})
export class Appointments implements OnInit {
  private readonly appointmentsApi = inject(AppointmentService);
  private readonly auth = inject(AuthService);

  readonly user = this.auth.currentUser;
  readonly items = signal<AppointmentBooking[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal('');

  ngOnInit(): void {
    this.appointmentsApi.mine().subscribe({
      next: (list) => {
        this.items.set(list);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.loading.set(false);
        this.errorMessage.set(readApiError(error));
      },
    });
  }

  formatTime(time: string): string {
    return time?.length >= 5 ? time.slice(0, 5) : time;
  }
}
