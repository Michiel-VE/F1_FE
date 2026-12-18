import { Routes } from '@angular/router';
import { authGuard } from './guards/auth/auth-guard';
import { personalPredictionGuard } from './guards/prediction-status/prediction-status-guard';
import { poolPredictionGuard } from './guards/prediction-status/pool-prediction-guard';

export const routes: Routes = [
  {
    path: 'drivers',
    loadComponent: () => import('./components/drivers/drivers').then((m) => m.Drivers),
    data: {
      seo: {
        title: 'Formula 1 Drivers | F1 App',
        description: 'Browse current and historical Formula 1 drivers, stats, and team histories.',
      },
    },
  },
  {
    path: 'drivers/career-history',
    loadComponent: () =>
      import('./components/drivers/career-history/career-history').then((m) => m.CareerHistory),
    data: {
      seo: {
        title: 'F1 Driver Career History | F1 App',
        description: 'Explore detailed Formula 1 driver career histories, results, and milestones.',
      },
    },
  },
  {
    path: 'drivers/career-history/:lastName',
    loadComponent: () =>
      import('./components/drivers/career-history/career-history').then((m) => m.CareerHistory),
    data: {
      seo: {
        title: 'Driver Career History | F1 App',
        description: 'Detailed Formula 1 driver career statistics and season-by-season results.',
      },
    },
  },
  {
    path: 'teams',
    loadComponent: () => import('./components/teams/teams').then((m) => m.Teams),
    data: {
      seo: {
        title: 'Formula 1 Teams | F1 App',
        description: 'View Formula 1 constructors, team lineups, and championship performance.',
      },
    },
  },
  {
    path: 'races',
    loadComponent: () => import('./components/races/races').then((m) => m.Races),
    data: {
      seo: {
        title: 'Formula 1 Races | F1 App',
        description: 'Check Formula 1 race schedules, circuits, and Grand Prix results.',
      },
    },
  },
  {
    path: 'privacy-policy',
    loadComponent: () =>
      import('./components/legal/privacy-policy/privacy-policy').then((m) => m.PrivacyPolicy),
    data: {
      seo: {
        title: 'Privacy Policy | F1 App',
        description: 'Privacy policy for F1 App.',
        robots: 'noindex, follow',
      },
    },
  },
  {
    path: 'terms-of-service',
    loadComponent: () =>
      import('./components/legal/terms-of-service/terms-of-service').then((m) => m.TermsOfService),
    data: {
      seo: {
        title: 'Terms of Service | F1 App',
        description: 'Terms of service for F1 App.',
        robots: 'noindex, follow',
      },
    },
  },
  {
    path: 'prediction',
    canActivate: [authGuard],
    data: {
      seo: {
        title: 'Predictions | F1 App',
        description: 'Manage your Formula 1 prediction pools.',
        robots: 'noindex, nofollow',
      },
    },
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./components/prediction/pool-dashboard/pool-dashboard').then(
            (m) => m.PoolDashboard,
          ),
      },
      {
        path: 'editor',
        loadComponent: () =>
          import('./components/prediction/constructor-prediction/constructor-prediction').then(
            (m) => m.ConstructorPrediction,
          ),
        canActivate: [personalPredictionGuard],
      },
      {
        path: 'editor/:poolId',
        loadComponent: () =>
          import('./components/prediction/constructor-prediction/constructor-prediction').then(
            (m) => m.ConstructorPrediction,
          ),
        canActivate: [poolPredictionGuard],
      },
      {
        path: 'view',
        loadComponent: () =>
          import('./components/prediction/prediction-view/prediction-view').then(
            (m) => m.PredictionView,
          ),
      },
      {
        path: 'view/:poolId',
        loadComponent: () =>
          import('./components/prediction/prediction-view/prediction-view').then(
            (m) => m.PredictionView,
          ),
      },
    ],
  },
  {
    path: 'login',
    loadComponent: () => import('./components/auth/login/login').then((m) => m.Login),
    data: {
      seo: {
        title: 'Login | F1 App',
        description: 'Sign in to access your F1 prediction pools.',
        robots: 'noindex, nofollow',
      },
    },
  },
  {
    path: '',
    loadComponent: () =>
      import('./components/landing-page/landing-page').then((m) => m.LandingPage),
    data: {
      seo: {
        title: 'F1 App — Drivers, Teams, Races & Career History',
        description: 'Explore Formula 1 drivers, teams, race calendars, and career histories.',
      },
    },
  },
  {
    path: '**',
    loadComponent: () => import('./components/not-found/not-found').then((m) => m.NotFound),
    data: {
      seo: {
        title: '404 — Page Not Found | F1 App',
        description: 'The requested Formula 1 App page could not be found.',
        robots: 'noindex, nofollow',
      },
    },
  },
];
