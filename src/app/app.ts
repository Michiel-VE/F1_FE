import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs/operators';
import { Navbar } from './components/navbar/navbar';
import { AuthService } from './services/auth/auth-service';
import { Toast } from './components/common/toast/toast';
import { SeoService } from './services/seo.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Navbar, Toast],
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('f1_app');

  private authService = inject(AuthService);
  private router = inject(Router);
  private activatedRoute = inject(ActivatedRoute);
  private seoService = inject(SeoService);

  constructor() {
    this.authService.checkAuth().subscribe();

    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe((event) => {
        let route = this.activatedRoute;
        while (route.firstChild) {
          route = route.firstChild;
        }

        const seo = route.snapshot.data['seo'] as
          | { title: string; description: string; robots?: string }
          | undefined;

        if (seo) {
          const cleanPath = event.urlAfterRedirects.split('?')[0].split('#')[0];
          this.seoService.update({
            title: seo.title,
            description: seo.description,
            robots: seo.robots,
            path: cleanPath,
          });
        }
      });
  }
}