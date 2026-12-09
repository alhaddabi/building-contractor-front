import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { readApiError } from '../api-error';
import { AuthService } from '../auth.service';
import { SiteHeader } from '../site-header/site-header';

function newPasswordsMatch(control: AbstractControl): ValidationErrors | null {
  const newPassword = control.get('newPassword')?.value ?? '';
  const confirmPassword = control.get('confirmPassword')?.value ?? '';
  if (!newPassword && !confirmPassword) {
    return null;
  }
  return newPassword === confirmPassword ? null : { passwordMismatch: true };
}

@Component({
  selector: 'app-profile',
  imports: [ReactiveFormsModule, RouterLink, SiteHeader],
  templateUrl: './profile.html',
})
export class Profile {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly formBuilder = inject(FormBuilder);

  readonly user = this.auth.currentUser;
  readonly submitting = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');

  readonly form = this.formBuilder.nonNullable.group(
    {
      fullName: ['', [Validators.required, Validators.maxLength(80)]],
      username: [
        '',
        [
          Validators.required,
          Validators.minLength(3),
          Validators.maxLength(30),
          Validators.pattern(/^[a-zA-Z0-9._-]+$/),
        ],
      ],
      email: ['', [Validators.required, Validators.email]],
      currentPassword: ['', Validators.required],
      newPassword: ['', [Validators.minLength(6), Validators.maxLength(72)]],
      confirmPassword: [''],
    },
    { validators: newPasswordsMatch },
  );

  constructor() {
    const user = this.user();
    if (!user) {
      void this.router.navigateByUrl('/login');
      return;
    }
    this.form.patchValue({
      fullName: user.fullName,
      username: user.username,
      email: user.email,
    });
  }

  submit(): void {
    const user = this.user();
    if (!user) {
      void this.router.navigateByUrl('/login');
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.successMessage.set('');
      this.errorMessage.set(this.formError());
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    const values = this.form.getRawValue();
    const newPassword = values.newPassword.trim();

    this.auth
      .updateProfile({
        userId: user.id,
        fullName: values.fullName.trim(),
        username: values.username.trim(),
        email: values.email.trim(),
        currentPassword: values.currentPassword,
        newPassword: newPassword ? newPassword : null,
      })
      .subscribe({
        next: (response) => {
          this.submitting.set(false);
          this.successMessage.set(response.message);
          this.form.patchValue({
            fullName: response.user.fullName,
            username: response.user.username,
            email: response.user.email,
            currentPassword: '',
            newPassword: '',
            confirmPassword: '',
          });
          this.form.markAsPristine();
        },
        error: (error: HttpErrorResponse) => {
          this.submitting.set(false);
          this.errorMessage.set(readApiError(error));
        },
      });
  }

  private formError(): string {
    if (this.form.hasError('passwordMismatch')) {
      return 'The two new passwords do not match.';
    }
    const username = this.form.controls.username;
    if (username.hasError('pattern') || username.hasError('minlength')) {
      return 'Username must be 3 to 30 characters: letters, numbers, dots, underscores, or hyphens.';
    }
    if (this.form.controls.email.hasError('email')) {
      return 'Enter a valid email address.';
    }
    if (this.form.controls.newPassword.hasError('minlength')) {
      return 'New password must be at least 6 characters.';
    }
    if (this.form.controls.currentPassword.hasError('required')) {
      return 'Enter your current password to save changes.';
    }
    return 'Please fill in every required field.';
  }
}
