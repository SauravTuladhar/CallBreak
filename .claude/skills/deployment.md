---
name: deployment
description: Deployment workflow for Callbreak - Vercel, GitHub Actions, performance, PWA
---

# Deployment Skill

## When to Use
- Deploying to production
- Setting up CI/CD
- Performance optimization
- Domain/configuration changes

## Vercel Deployment

### Quick Deploy
```bash
# Install CLI
npm install -g vercel

# Login
vercel login

# Deploy preview
vercel

# Deploy production
vercel --prod
```

### Project Settings (Vercel Dashboard)
- **Framework Preset**: Other
- **Build Command**: `echo 'Static site - no build needed'`
- **Output Directory**: `src`
- **Install Command**: `npm ci` (optional)

### vercel.json (Already Configured)
```json
{
  "buildCommand": "echo 'Static site - no build needed'",
  "outputDirectory": "src",
  "rewrites": [{ "source": "/(.*)", "destination": "/$1" }],
  "headers": [
    { "source": "/src/(.*)\\.js", "headers": [
      { "key": "Content-Type", "value": "application/javascript; charset=utf-8" }
    ]},
    { "source": "/src/(.*)\\.css", "headers": [
      { "key": "Content-Type", "value": "text/css; charset=utf-8" }
    ]}
  ]
}
```

## GitHub Actions CI/CD

### Required Secrets (GitHub Settings → Secrets)
| Secret | Source |
|--------|--------|
| `VERCEL_TOKEN` | Vercel Account Settings → Tokens |
| `VERCEL_ORG_ID` | `vercel inspect` or project settings |
| `VERCEL_PROJECT_ID` | `vercel inspect` or project settings |

### Workflow File
```yaml
# .github/workflows/deploy.yml
name: Deploy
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
      - run: npx vitest run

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

## Performance Optimization

### Core Web Vitals Targets
| Metric | Good | Target |
|--------|------|--------|
| LCP | < 2.5s | < 1.5s |
| FID | < 100ms | < 50ms |
| CLS | < 0.1 | < 0.05 |

### Current Optimizations
- No build step (static ES modules)
- CSS custom properties (no runtime theming)
- Web Audio API (no audio files)
- localStorage (no backend calls)
- Minimal dependencies (serve only for dev)

### Additional Optimizations (Future)
```html
<!-- index.html - Add resource hints -->
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="dns-prefetch" href="https://fonts.gstatic.com">

<!-- Service Worker for offline -->
<link rel="manifest" href="/manifest.json">
<script>
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js');
}
</script>
```

## Custom Domain
1. Vercel Dashboard → Project → Domains
2. Add domain (e.g., `callbreak.game`)
3. DNS Configuration:
   ```
   @    A     76.76.21.21
   www  CNAME cname.vercel-dns.com
   ```
4. SSL auto-provisioned

## Monitoring
- **Vercel Analytics** - Enable in project settings
- **Speed Insights** - Enable for Core Web Vitals
- **Error Tracking** - Add Sentry (future)

## Commands Reference
```bash
# Local development
npx serve src -l 8080

# Preview deployment
vercel

# Production deployment
vercel --prod

# List deployments
vercel list

# View logs
vercel logs <deployment-url>

# Remove deployment
vercel remove <deployment-url>

# Environment variables
vercel env add VAR_NAME
vercel env ls
```