import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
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
  private readonly destroyRef = inject(DestroyRef);
  readonly shortlist = inject(ShortlistService);
  readonly trades = TRADES;
  readonly places = ['Muscat', 'Mutrah', 'Nizwa', 'Bahla', 'Sohar', 'Salalah'];
  readonly contractors = signal<Contractor[]>([]);
  readonly slide = signal(0);
  readonly trade = signal('All');
  readonly city = signal('');
  readonly query = signal('');
  readonly loading = signal(true);
  readonly loadError = signal('');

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
    const city = this.city().trim().toLowerCase();
    const query = this.query().trim().toLowerCase();
    return this.contractors()
      .filter((contractor) => trade === 'All' || contractor.trade === trade)
      .filter((contractor) => !city || this.matchesCity(contractor, city))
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

  selectCity(place: string): void {
    this.city.update((current) => (current === place ? '' : place));
  }

  onSearch(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  private matchesCity(contractor: Contractor, city: string): boolean {
    if (contractor.city.toLowerCase().includes(city)) {
      return true;
    }
    return (contractor.works ?? []).some((work) => work.place.toLowerCase().includes(city));
  }
}
