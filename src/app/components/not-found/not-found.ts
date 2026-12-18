import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';

interface Endpoint {
  title: string;
  desc: string;
  btn: string;
  linkTo?: string;
  state?: Record<string, unknown>;
}

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './not-found.html',
  styleUrl: './not-found.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFound implements OnInit {
  private readonly titleService = inject(Title);
  private readonly metaService = inject(Meta);

  readonly currentYear = signal(new Date().getFullYear());

  readonly endpoints = signal<Endpoint[]>([
    {
      title: `Season ${this.currentYear()} F1 Drivers`,
      desc: 'Get a full list of every Formula 1 driver for the current season.',
      btn: `View ${this.currentYear()} Drivers`,
      linkTo: '/drivers',
    },
    {
      title: 'Career History',
      desc: 'Explore a driver’s full career statistics and performance timeline.',
      btn: 'Explore',
      linkTo: '/drivers/career-history',
      state: { random: true },
    },
  ]);

  ngOnInit(): void {
    this.titleService.setTitle('404 — Page Not Found | F1 App');
    this.metaService.updateTag({
      name: 'description',
      content: 'The requested Formula 1 App page could not be found.',
    });
    this.metaService.updateTag({
      name: 'robots',
      content: 'noindex, nofollow',
    });
  }
}