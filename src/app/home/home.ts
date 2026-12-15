import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../auth.service';
import { TRADES } from '../contractors.data';
import { Contractor } from '../models';
import { PostService } from '../post.service';
import { ShortlistService } from '../shortlist.service';
import { SiteHeader } from '../site-header/site-header';

@Component({
  selector: 'app-home',
  imports: [RouterLink, SiteHeader],
  templateUrl: './home.html',
})
export class Home implements OnInit {
  private readonly postsApi = inject(PostService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly shortlist = inject(ShortlistService);
  readonly trades = TRADES;
  readonly contractors = signal<Contractor[]>([]);
  readonly slide = signal(0);
  readonly trade = signal('All');
  readonly query = signal('');
  readonly loading = signal(true);
  readonly loadError = signal('');
  readonly showConfirm = signal(false);
  readonly isAdmin = this.auth.isAdmin;

  readonly slides = computed(() => this.contractors());
  readonly current = computed(() => {
    const list = this.slides();
    if (list.length === 0) {
      return null;
    }
    return list[this.slide() % list.length];
  });

  readonly visible = computed(() => {
    const trade = this.trade();
    const query = this.query().trim().toLowerCase();
    return this.contractors()
      .filter((contractor) => trade === 'All' || contractor.trade === trade)
      .filter((contractor) => {
        if (!query) {
          return true;
        }
        return (
          contractor.company.toLowerCase().includes(query) ||
          contractor.name.toLowerCase().includes(query) ||
          contractor.city.toLowerCase().includes(query) ||
          contractor.trade.toLowerCase().includes(query)
        );
      })
      .slice()
      .sort((left, right) => left.company.localeCompare(right.company));
  });

  ngOnInit(): void {
    this.postsApi.loadAll().subscribe({
      next: (list) => {
        this.contractors.set(list);
        this.shortlist.syncWith(list);
        this.loading.set(false);
        if (list.length === 0) {
          return;
        }
        const timer = window.setInterval(() => {
          this.slide.update((index) => (index + 1) % list.length);
        }, 5000);
        this.destroyRef.onDestroy(() => window.clearInterval(timer));
      },
      error: () => {
        this.loading.set(false);
        this.loadError.set('Could not load contractor posts. Is the backend running?');
      },
    });
  }

  onSearch(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  openAddWorkConfirm(): void {
    this.showConfirm.set(true);
  }

  closeConfirm(): void {
    this.showConfirm.set(false);
  }

  confirmAddWork(): void {
    this.showConfirm.set(false);
    void this.router.navigateByUrl('/submit-work');
  }
}
