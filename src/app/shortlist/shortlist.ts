import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PostService } from '../post.service';
import { ShortlistService } from '../shortlist.service';
import { SiteHeader } from '../site-header/site-header';

@Component({
  selector: 'app-shortlist',
  imports: [RouterLink, SiteHeader],
  templateUrl: './shortlist.html',
})
export class Shortlist implements OnInit {
  private readonly postsApi = inject(PostService);
  readonly shortlist = inject(ShortlistService);

  ngOnInit(): void {
    this.postsApi.loadAll().subscribe({
      next: (list) => this.shortlist.syncWith(list),
    });
  }
}
