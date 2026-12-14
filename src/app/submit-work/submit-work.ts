import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { readApiError } from '../api-error';
import { AuthService } from '../auth.service';
import { PastWork, PostPayload } from '../models';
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
  readonly trades = ['Villas', 'Forts & stone', 'Commercial', 'Renovation', 'Majlis'];

  readonly form = this.formBuilder.nonNullable.group({
    slug: ['', [Validators.required, Validators.maxLength(80)]],
    name: [this.user()?.fullName ?? '', Validators.required],
    company: ['', Validators.required],
    trade: ['Villas', Validators.required],
    city: ['', Validators.required],
    phone: ['', Validators.required],
    email: [this.user()?.email ?? '', [Validators.required, Validators.email]],
    years: [5, [Validators.required, Validators.min(0), Validators.max(80)]],
    rating: [4.5, [Validators.required, Validators.min(0), Validators.max(5)]],
    reviews: [0, [Validators.required, Validators.min(0)]],
    license: ['', Validators.required],
    about: ['', Validators.required],
    cover: [
      'https://images.pexels.com/photos/30799019/pexels-photo-30799019.jpeg?auto=compress&cs=tinysrgb&fit=crop&w=1400&h=900',
      Validators.required,
    ],
    workTitle: ['My recent project', Validators.required],
    workYear: [new Date().getFullYear(), Validators.required],
    workPlace: ['Muscat', Validators.required],
    workSummary: ['Describe what you built.', Validators.required],
    workImage: [
      'https://images.pexels.com/photos/30799019/pexels-photo-30799019.jpeg?auto=compress&cs=tinysrgb&fit=crop&w=1400&h=900',
      Validators.required,
    ],
  });

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorMessage.set('Please fill in every required field.');
      return;
    }

    const values = this.form.getRawValue();
    const works: PastWork[] = [
      {
        title: values.workTitle.trim(),
        year: Number(values.workYear),
        place: values.workPlace.trim(),
        summary: values.workSummary.trim(),
        image: values.workImage.trim(),
      },
    ];

    const payload: PostPayload = {
      slug: values.slug.trim(),
      name: values.name.trim(),
      company: values.company.trim(),
      trade: values.trade.trim(),
      city: values.city.trim(),
      phone: values.phone.trim(),
      email: values.email.trim(),
      years: Number(values.years),
      rating: Number(values.rating),
      reviews: Number(values.reviews),
      license: values.license.trim(),
      about: values.about.trim(),
      cover: values.cover.trim(),
      works,
    };

    this.submitting.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.postsApi.submit(payload).subscribe({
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
}
