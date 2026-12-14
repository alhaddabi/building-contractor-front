import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { AppointmentService } from '../appointment.service';
import { readApiError } from '../api-error';
import { Contractor } from '../models';
import { PostService } from '../post.service';
import { ShortlistService } from '../shortlist.service';
import { SiteHeader } from '../site-header/site-header';

interface CalendarDay {
  date: string;
  day: number;
  inMonth: boolean;
  disabled: boolean;
}

@Component({
  selector: 'app-contractor-detail',
  imports: [RouterLink, SiteHeader],
  templateUrl: './contractor-detail.html',
})
export class ContractorDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly postsApi = inject(PostService);
  private readonly appointments = inject(AppointmentService);
  readonly shortlist = inject(ShortlistService);
  private readonly id = toSignal(this.route.paramMap.pipe(map((params) => params.get('id'))));

  readonly contractor = signal<Contractor | null>(null);
  readonly missing = signal(false);

  readonly showBookButton = signal(false);
  readonly showCalendar = signal(false);
  readonly selectedDate = signal('');
  readonly selectedTime = signal('');
  readonly bookedTimes = signal<string[]>([]);
  readonly loadingSlots = signal(false);
  readonly booking = signal(false);
  readonly bookError = signal('');
  readonly bookSuccess = signal('');
  readonly viewMonth = signal(this.startOfMonth(new Date()));

  readonly timeSlots = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00'];

  readonly monthLabel = computed(() => {
    const month = this.viewMonth();
    return month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  });

  readonly calendarDays = computed(() => this.buildCalendar(this.viewMonth()));

  ngOnInit(): void {
    const slug = this.id();
    if (!slug) {
      this.missing.set(true);
      return;
    }
    this.postsApi.getBySlug(slug).subscribe({
      next: (post) => this.contractor.set(post),
      error: () => this.missing.set(true),
    });
  }

  onCoverClick(): void {
    this.showBookButton.set(true);
    this.bookError.set('');
    this.bookSuccess.set('');
  }

  openCalendar(): void {
    const today = this.formatDate(new Date());
    this.selectedDate.set(today);
    this.selectedTime.set('');
    this.bookError.set('');
    this.bookSuccess.set('');
    this.showCalendar.set(true);
    this.loadSlots(today);
  }

  closeCalendar(): void {
    this.showCalendar.set(false);
  }

  prevMonth(): void {
    const current = this.viewMonth();
    this.viewMonth.set(new Date(current.getFullYear(), current.getMonth() - 1, 1));
  }

  nextMonth(): void {
    const current = this.viewMonth();
    this.viewMonth.set(new Date(current.getFullYear(), current.getMonth() + 1, 1));
  }

  selectDate(day: CalendarDay): void {
    if (!day.inMonth || day.disabled) {
      return;
    }
    this.selectedDate.set(day.date);
    this.selectedTime.set('');
    this.bookError.set('');
    this.loadSlots(day.date);
  }

  selectTime(time: string): void {
    if (this.bookedTimes().includes(time) || this.isPastSlot(this.selectedDate(), time)) {
      return;
    }
    this.selectedTime.set(time);
    this.bookError.set('');
  }

  isTimeTaken(time: string): boolean {
    return this.bookedTimes().includes(time) || this.isPastSlot(this.selectedDate(), time);
  }

  confirmBooking(): void {
    const person = this.contractor();
    const date = this.selectedDate();
    const time = this.selectedTime();
    if (!person || !date || !time) {
      this.bookError.set('Choose a date and a time first.');
      return;
    }

    this.booking.set(true);
    this.bookError.set('');
    this.bookSuccess.set('');

    this.appointments
      .book({
        postSlug: person.id,
        date,
        time: `${time}:00`,
      })
      .subscribe({
        next: () => {
          this.booking.set(false);
          this.bookSuccess.set(`Booked for ${date} at ${time}.`);
          this.selectedTime.set('');
          this.loadSlots(date);
        },
        error: (error: HttpErrorResponse) => {
          this.booking.set(false);
          this.bookError.set(readApiError(error));
          this.loadSlots(date);
        },
      });
  }

  private loadSlots(date: string): void {
    const person = this.contractor();
    if (!person) {
      return;
    }
    this.loadingSlots.set(true);
    this.appointments.bookedTimes(person.id, date).subscribe({
      next: (times) => {
        this.bookedTimes.set(times.map((time) => time.slice(0, 5)));
        this.loadingSlots.set(false);
      },
      error: () => {
        this.bookedTimes.set([]);
        this.loadingSlots.set(false);
        this.bookError.set('Could not load booked times. Is the backend running?');
      },
    });
  }

  private buildCalendar(month: Date): CalendarDay[] {
    const year = month.getFullYear();
    const monthIndex = month.getMonth();
    const first = new Date(year, monthIndex, 1);
    const startOffset = (first.getDay() + 6) % 7; // Monday-first
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    const today = this.formatDate(new Date());
    const cells: CalendarDay[] = [];

    for (let i = 0; i < startOffset; i++) {
      cells.push({ date: '', day: 0, inMonth: false, disabled: true });
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const date = this.formatDate(new Date(year, monthIndex, day));
      cells.push({
        date,
        day,
        inMonth: true,
        disabled: date < today,
      });
    }

    while (cells.length % 7 !== 0) {
      cells.push({ date: '', day: 0, inMonth: false, disabled: true });
    }

    return cells;
  }

  private startOfMonth(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), 1);
  }

  private formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private isPastSlot(date: string, time: string): boolean {
    if (!date) {
      return true;
    }
    const today = this.formatDate(new Date());
    if (date > today) {
      return false;
    }
    if (date < today) {
      return true;
    }
    const [hours, minutes] = time.split(':').map(Number);
    const now = new Date();
    return hours < now.getHours() || (hours === now.getHours() && minutes <= now.getMinutes());
  }
}
