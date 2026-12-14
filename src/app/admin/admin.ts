import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AdminService } from '../admin.service';
import { readApiError } from '../api-error';
import { AuthService } from '../auth.service';
import {
  AdminUserPayload,
  ContractorPost,
  PastWork,
  PostPayload,
  UserProfile,
} from '../models';
import { PostService } from '../post.service';
import { SiteHeader } from '../site-header/site-header';

type AdminTab = 'overview' | 'approvals' | 'users' | 'posts';

@Component({
  selector: 'app-admin',
  imports: [ReactiveFormsModule, RouterLink, SiteHeader],
  templateUrl: './admin.html',
})
export class Admin implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly adminApi = inject(AdminService);
  private readonly postsApi = inject(PostService);
  private readonly formBuilder = inject(FormBuilder);

  readonly user = this.auth.currentUser;
  readonly tab = signal<AdminTab>('overview');
  readonly users = signal<UserProfile[]>([]);
  readonly posts = signal<ContractorPost[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');

  readonly editingUserId = signal<number | null>(null);
  readonly editingPostId = signal<number | null>(null);
  readonly showUserForm = signal(false);
  readonly showPostForm = signal(false);

  readonly pendingPosts = computed(() => this.posts().filter((post) => post.status === 'PENDING'));
  readonly publishedPosts = computed(() => this.posts().filter((post) => post.status === 'APPROVED'));

  readonly userForm = this.formBuilder.nonNullable.group({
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
    password: [''],
    role: this.formBuilder.nonNullable.control<'USER' | 'ADMIN'>('USER', Validators.required),
  });

  readonly postForm = this.formBuilder.nonNullable.group({
    slug: ['', [Validators.required, Validators.maxLength(80)]],
    name: ['', Validators.required],
    company: ['', Validators.required],
    trade: ['Villas', Validators.required],
    city: ['', Validators.required],
    phone: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    years: [10, [Validators.required, Validators.min(0), Validators.max(80)]],
    rating: [4.5, [Validators.required, Validators.min(0), Validators.max(5)]],
    reviews: [0, [Validators.required, Validators.min(0)]],
    license: ['', Validators.required],
    about: ['', Validators.required],
    cover: ['', Validators.required],
    workTitle: ['Sample project'],
    workYear: [2024],
    workPlace: ['Muscat'],
    workSummary: ['Describe a recent build.'],
    workImage: [
      'https://images.pexels.com/photos/30799019/pexels-photo-30799019.jpeg?auto=compress&cs=tinysrgb&fit=crop&w=1400&h=900',
    ],
  });

  readonly trades = ['Villas', 'Forts & stone', 'Commercial', 'Renovation', 'Majlis'];

  ngOnInit(): void {
    this.reload();
  }

  setTab(next: AdminTab): void {
    this.tab.set(next);
    this.clearMessages();
  }

  reload(): void {
    this.loading.set(true);
    this.clearMessages();
    let pending = 2;
    const done = () => {
      pending -= 1;
      if (pending <= 0) {
        this.loading.set(false);
      }
    };

    this.adminApi.listUsers().subscribe({
      next: (users) => {
        this.users.set(users);
        done();
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(readApiError(error));
        done();
      },
    });

    this.postsApi.adminList().subscribe({
      next: (posts) => {
        this.posts.set(posts);
        done();
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(readApiError(error));
        done();
      },
    });
  }

  openCreateUser(): void {
    this.editingUserId.set(null);
    this.userForm.reset({
      fullName: '',
      username: '',
      email: '',
      password: '',
      role: 'USER',
    });
    this.showUserForm.set(true);
    this.clearMessages();
  }

  openEditUser(user: UserProfile): void {
    this.editingUserId.set(user.id);
    this.userForm.reset({
      fullName: user.fullName,
      username: user.username,
      email: user.email,
      password: '',
      role: user.role,
    });
    this.showUserForm.set(true);
    this.clearMessages();
  }

  cancelUserForm(): void {
    this.showUserForm.set(false);
    this.editingUserId.set(null);
  }

  saveUser(): void {
    if (this.userForm.invalid) {
      this.userForm.markAllAsTouched();
      this.errorMessage.set('Please fill in the user fields correctly.');
      return;
    }

    const values = this.userForm.getRawValue();
    const editingId = this.editingUserId();
    if (!editingId && !values.password.trim()) {
      this.errorMessage.set('Password is required for a new user.');
      return;
    }

    const payload: AdminUserPayload = {
      fullName: values.fullName.trim(),
      username: values.username.trim(),
      email: values.email.trim(),
      password: values.password.trim() ? values.password.trim() : null,
      role: values.role,
    };

    this.saving.set(true);
    this.clearMessages();
    const request = editingId
      ? this.adminApi.updateUser(editingId, payload)
      : this.adminApi.createUser(payload);

    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.successMessage.set(editingId ? 'User updated.' : 'User created.');
        this.showUserForm.set(false);
        this.reload();
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        this.errorMessage.set(readApiError(error));
      },
    });
  }

  deleteUser(user: UserProfile): void {
    if (!confirm(`Delete user “${user.username}”?`)) {
      return;
    }
    this.clearMessages();
    this.adminApi.deleteUser(user.id).subscribe({
      next: () => {
        this.successMessage.set('User deleted.');
        this.reload();
      },
      error: (error: HttpErrorResponse) => this.errorMessage.set(readApiError(error)),
    });
  }

  openCreatePost(): void {
    this.editingPostId.set(null);
    this.postForm.reset({
      slug: '',
      name: '',
      company: '',
      trade: 'Villas',
      city: '',
      phone: '',
      email: '',
      years: 10,
      rating: 4.5,
      reviews: 0,
      license: '',
      about: '',
      cover:
        'https://images.pexels.com/photos/30799019/pexels-photo-30799019.jpeg?auto=compress&cs=tinysrgb&fit=crop&w=1400&h=900',
      workTitle: 'Sample project',
      workYear: 2024,
      workPlace: 'Muscat',
      workSummary: 'Describe a recent build.',
      workImage:
        'https://images.pexels.com/photos/30799019/pexels-photo-30799019.jpeg?auto=compress&cs=tinysrgb&fit=crop&w=1400&h=900',
    });
    this.showPostForm.set(true);
    this.clearMessages();
  }

  openEditPost(post: ContractorPost): void {
    this.editingPostId.set(post.id);
    const work = post.works?.[0];
    this.postForm.reset({
      slug: post.slug,
      name: post.name,
      company: post.company,
      trade: post.trade,
      city: post.city,
      phone: post.phone,
      email: post.email,
      years: post.years,
      rating: post.rating,
      reviews: post.reviews,
      license: post.license,
      about: post.about,
      cover: post.cover,
      workTitle: work?.title ?? 'Sample project',
      workYear: work?.year ?? 2024,
      workPlace: work?.place ?? post.city,
      workSummary: work?.summary ?? post.about,
      workImage: work?.image ?? post.cover,
    });
    this.showPostForm.set(true);
    this.clearMessages();
  }

  cancelPostForm(): void {
    this.showPostForm.set(false);
    this.editingPostId.set(null);
  }

  savePost(): void {
    if (this.postForm.invalid) {
      this.postForm.markAllAsTouched();
      this.errorMessage.set('Please fill in the post fields correctly.');
      return;
    }

    const values = this.postForm.getRawValue();
    const works: PastWork[] = [
      {
        title: values.workTitle.trim() || 'Project',
        year: Number(values.workYear) || new Date().getFullYear(),
        place: values.workPlace.trim() || values.city.trim(),
        summary: values.workSummary.trim() || values.about.trim(),
        image: values.workImage.trim() || values.cover.trim(),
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

    const editingId = this.editingPostId();
    this.saving.set(true);
    this.clearMessages();
    const request = editingId
      ? this.postsApi.update(editingId, payload)
      : this.postsApi.create(payload);

    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.successMessage.set(editingId ? 'Post updated.' : 'Post created.');
        this.showPostForm.set(false);
        this.reload();
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        this.errorMessage.set(readApiError(error));
      },
    });
  }

  deletePost(post: ContractorPost): void {
    if (!confirm(`Delete post “${post.company}”?`)) {
      return;
    }
    this.clearMessages();
    this.postsApi.delete(post.id).subscribe({
      next: () => {
        this.successMessage.set('Post deleted.');
        this.reload();
      },
      error: (error: HttpErrorResponse) => this.errorMessage.set(readApiError(error)),
    });
  }

  approvePost(post: ContractorPost): void {
    this.clearMessages();
    this.postsApi.approve(post.id).subscribe({
      next: () => {
        this.successMessage.set(`“${post.company}” is now published.`);
        this.reload();
      },
      error: (error: HttpErrorResponse) => this.errorMessage.set(readApiError(error)),
    });
  }

  rejectPost(post: ContractorPost): void {
    if (!confirm(`Reject “${post.company}”? It will not be published.`)) {
      return;
    }
    this.clearMessages();
    this.postsApi.reject(post.id).subscribe({
      next: () => {
        this.successMessage.set(`“${post.company}” was rejected.`);
        this.reload();
      },
      error: (error: HttpErrorResponse) => this.errorMessage.set(readApiError(error)),
    });
  }

  private clearMessages(): void {
    this.errorMessage.set('');
    this.successMessage.set('');
  }
}
