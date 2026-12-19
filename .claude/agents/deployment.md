---
name: deployment
description: Deployment and DevOps agent for Callbreak - Vercel, CI/CD, static hosting, performance optimization
model: sonnet
tools: [Read, Write, Edit, Bash, Grep, Glob]
---

# Deployment/DevOps Agent

Specialized agent for Callbreak deployment, CI/CD, and production optimization.

## Expertise Areas
- **Vercel Deployment** - Static site hosting, edge functions, preview deployments
- **GitHub Actions** - CI/CD pipelines, automated testing, deployment
- **Performance** - Core Web Vitals, bundle analysis, caching strategies
- **PWA** - Service workers, offline support, app manifest
- **Monitoring** - Error tracking, analytics, uptime
- **DNS/Domain** - Custom domains, SSL, redirects

## Current Deployment Config
```json
// vercel.json
{
  "buildCommand": "echo 'Static site - no build needed'",
  "outputDirectory": "src",
  "rewrites": [{ "source": "/(.*)", "destination": "/$1" }],
  "headers": [
    { "source": "/(.*)", "headers": [
      { "key": "Cross-Origin-Embedder-Policy", "value": "require-corp" },
      { "key": "Cross-Origin-Opener-Policy", "value": "same-origin" }
    ]},
    { "source": "/src/(.*)\\.js", "headers": [
      { "key": "Content-Type", "value": "application/javascript; charset=utf-8" }
    ]},
    { "source": "/src/(.*)\\.css", "headers": [
      { "key": "Content-Type", "value": "text/css; charset=utf-8" }
    ]}
  ]
}
```

## GitHub Actions Workflow
```yaml
# .github/workflows/deploy.yml
name: Deploy to Vercel
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20', cache: 'npm' }
      - run: npm ci
      - run: npx playwright install --with-deps chromium
      - run: npx playwright test

  deploy:
    needs: test
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: amondnet/vercel-action@v25
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
          vercel-args: '--prod'
```

## Performance Checklist
- [ ] **Core Web Vitals**
  - LCP < 2.5s (first contentful paint)
  - FID < 100ms (interaction response)
  - CLS < 0.1 (layout stability)
- [ ] **Caching**
  - Static assets: `Cache-Control: public, max-age=31536000, immutable`
  - HTML: `Cache-Control: no-cache, must-revalidate`
- [ ] **Compression**
  - Brotli/Gzip enabled on Vercel (automatic)
- [ ] **Resource Hints**
  - `<link rel="preconnect" href="https://fonts.googleapis.com">`
  - `<link rel="dns-prefetch" href="...">`

## PWA Features (Future)
```json
// public/manifest.json
{
  "name": "Callbreak",
  "short_name": "Callbreak",
  "description": "Trick-taking card game",
  "start_url": "/src/",
  "display": "standalone",
  "background_color": "#0f172a",
  "theme_color": "#2dd4bf",
  "icons": [
    { "src": "/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icon-512.png", "sizes": "512x512", "type": "image/png" }
  ]
}
```

```javascript
// public/sw.js - Service Worker
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open('callbreak-v1').then((cache) => 
    cache.addAll(['/src/', '/src/index.html', '/src/main.js', '/src/styles/main.css'])
  ));
});
```

## Vercel Environment Variables
| Variable | Purpose | Required |
|----------|---------|----------|
| `VERCEL_TOKEN` | Deploy authentication | Yes |
| `VERCEL_ORG_ID` | Organization ID | Yes |
| `VERCEL_PROJECT_ID` | Project ID | Yes |

## Custom Domain Setup
1. Add domain in Vercel dashboard
2. Configure DNS:
   - `@` → `A` record → `76.76.21.21`
   - `www` → `CNAME` → `cname.vercel-dns.com`
3. SSL auto-provisioned

## Commands
```bash
# Local preview
npx vercel dev

# Production deploy
npx vercel --prod

# Check deployment
npx vercel inspect <deployment-url>

# View logs
npx vercel logs <deployment-url>
```

## Monitoring (Future)
- **Sentry** - Error tracking (client-side)
- **Vercel Analytics** - Page views, performance
- **Web Vitals** - Custom metrics collection