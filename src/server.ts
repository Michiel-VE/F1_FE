import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import helmet from 'helmet';
import crypto from 'node:crypto';
import { join, resolve } from 'node:path';

const browserDistFolder = process.env['BROWSER_DIST_FOLDER']
  ? resolve(process.env['BROWSER_DIST_FOLDER'])
  : join(import.meta.dirname, '../browser');

const isProduction = process.env['NODE_ENV'] === 'production';

const SITE_URL = (
  process.env['SITE_URL'] ?? (isProduction ? 'https://f1.michielve.be' : 'http://localhost:4200')
).replace(/\/+$/, '');

const allowedHosts = isProduction
  ? ['f1.michielve.be']
  : ['f1.michielve.be', 'localhost', '127.0.0.1'];

const KNOWN_PREFIXES = [
  '/',
  '/drivers',
  '/teams',
  '/races',
  '/privacy-policy',
  '/terms-of-service',
  '/prediction',
  '/login',
];

function isKnownRoutePath(pathname: string): boolean {
  const normalized = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  return KNOWN_PREFIXES.some((prefix) =>
    prefix === '/' ? normalized === '/' : normalized === prefix || normalized.startsWith(`${prefix}/`),
  );
}

const app = express();

app.set('trust proxy', true);

app.use((_req, res, next) => {
  res.locals['cspNonce'] = crypto.randomBytes(16).toString('base64');
  next();
});

app.use((req, res, next) => {
  const nonce = `'nonce-${res.locals['cspNonce']}'`;

  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", nonce],
        scriptSrcAttr: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        styleSrcElem: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        imgSrc: ["'self'", 'data:', 'https:'],
        connectSrc: [
          "'self'",
          'https://f1-api.michielve.be',
          'http://localhost:8080',
          'https://accounts.google.com',
        ],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      },
    },
  })(req, res, next);
});

app.use((req, res, next) => {
  if (req.path.startsWith('/prediction/')) {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
  }
  next();
});

app.get('/robots.txt', (_req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.sendFile(join(browserDistFolder, 'robots.txt'));
});

app.get('/sitemap.xml', (_req, res) => {
  const urls = [
    `${SITE_URL}/`,
    `${SITE_URL}/drivers`,
    `${SITE_URL}/drivers/career-history`,
    `${SITE_URL}/teams`,
    `${SITE_URL}/races`,
  ];
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((loc) => `  <url><loc>${loc}</loc></url>`),
    '</urlset>',
  ].join('\n');

  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.type('application/xml').send(xml);
});

const angularApp = new AngularNodeAppEngine({
  allowedHosts,
  trustProxyHeaders: true,
});

function injectScriptNonce(html: string, nonce: string): string {
  if (!nonce) {
    return html;
  }

  return html.replace(/<script(?![^>]*\bnonce=)/gi, `<script nonce="${nonce}"`);
}

app.use(
  express.static(browserDistFolder, {
    maxAge: '1y',
    index: false,
    redirect: false,
  }),
);

app.use((req, res, next) => {
  const nonce = res.locals['cspNonce'] as string;
  const isNotFoundRoute = !isKnownRoutePath(req.path);

  angularApp
    .handle(req)
    .then(async (response) => {
      if (!response) {
        res.status(404).type('text/plain').send('Not Found');
        return;
      }

      const contentType = response.headers.get('content-type') ?? '';
      if (contentType.includes('text/html')) {
        const html = await response.text();
        const updatedHtml = injectScriptNonce(html, nonce);
        const headers = new Headers(response.headers);
        headers.delete('content-length');

        const status = isNotFoundRoute ? 404 : response.status;
        if (isNotFoundRoute) {
          headers.set('X-Robots-Tag', 'noindex, nofollow');
        }

        const patchedResponse = new Response(updatedHtml, {
          status,
          statusText: isNotFoundRoute ? 'Not Found' : response.statusText,
          headers,
        });

        writeResponseToNodeResponse(patchedResponse, res);
        return;
      }

      writeResponseToNodeResponse(response, res);
    })
    .catch(next);
});

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).type('text/plain').send('Internal Server Error');
});

if (isMainModule(import.meta.url) || process.env['pm_id']) {
  const port = process.env['PORT'] || 4000;
  app.listen(port, (error) => {
    if (error) {
      throw error;
    }

    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

export const reqHandler = createNodeRequestHandler(app);