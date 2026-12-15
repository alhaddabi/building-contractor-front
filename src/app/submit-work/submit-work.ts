import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';
import { readApiError } from '../api-error';
import { AuthService } from '../auth.service';
import { PostPayload } from '../models';
import { PostService } from '../post.service';
import { SiteHeader } from '../site-header/site-header';

@Component({
  selector: 'app-submit-work',
  imports: [ReactiveFormsModule, RouterLink, SiteHeader],
  templateUrl: './submit-work.html',
})
export class SubmitWork {
  private readonly auth = inject(AuthService);
  private readonly postsApi = inject(PostService);
  private readonly router = inject(Router);
  private readonly formBuilder = inject(FormBuilder);

  readonly user = this.auth.currentUser;
  readonly submitting = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');
  readonly photoPreview = signal<string | null>(null);
  readonly trades = ['Villas', 'Forts & stone', 'Commercial', 'Renovation', 'Majlis'];

  private selectedFile: File | null = null;

  readonly form = this.formBuilder.nonNullable.group({
    company: ['', Validators.required],
    trade: ['Villas', Validators.required],
    city: ['', Validators.required],
    phone: ['', Validators.required],
  });

  onPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    if (!file) {
      this.selectedFile = null;
      this.photoPreview.set(null);
      return;
    }
    if (!file.type.startsWith('image/')) {
      this.errorMessage.set('Please choose an image file.');
      input.value = '';
      this.selectedFile = null;
      this.photoPreview.set(null);
      return;
    }
    this.selectedFile = file;
    this.errorMessage.set('');
    const reader = new FileReader();
    reader.onload = () => this.photoPreview.set(String(reader.result));
    reader.readAsDataURL(file);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorMessage.set('Please fill in company, trade, city, and phone.');
      return;
    }
    if (!this.selectedFile) {
      this.errorMessage.set('Please upload a cover photo from your device.');
      return;
    }

    const values = this.form.getRawValue();
    const company = values.company.trim();
    const city = values.city.trim();
    const phone = values.phone.trim();
    const trade = values.trade.trim();
    const user = this.user();

    this.submitting.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.postsApi
      .uploadImage(this.selectedFile)
      .pipe(
        switchMap((upload) => {
          const payload: PostPayload = {
            slug: this.slugFromCompany(company),
            name: user?.fullName?.trim() || user?.username || company,
            company,
            trade,
            city,
            phone,
            email: user?.email?.trim() || 'pending@archbuild.local',
            years: 5,
            rating: 0,
            reviews: 0,
            license: 'Pending review',
            about: `${company} is a ${trade.toLowerCase()} contractor in ${city}. Call ${phone}.`,
            cover: upload.url,
            works: [],
          };
          return this.postsApi.submit(payload);
        }),
      )
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.successMessage.set(
            'Your work was sent. An admin must confirm it before it appears on ArchBuild.',
          );
          window.setTimeout(() => void this.router.navigateByUrl('/home'), 1800);
        },
        error: (error: HttpErrorResponse) => {
          this.submitting.set(false);
          this.errorMessage.set(readApiError(error));
        },
      });
  }

  private slugFromCompany(company: string): string {
    const base = company
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60);
    const suffix = Date.now().toString(36).slice(-4);
    return `${base || 'firm'}-${suffix}`;
  }
}
