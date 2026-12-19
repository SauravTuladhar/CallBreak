---
name: mobile
description: Mobile/Touch specialist for Callbreak - touch interactions, PWA, responsive gestures, mobile performance
model: sonnet
tools: [Read, Write, Edit, Bash, Grep, Glob]
---

# Mobile/Touch Agent

Specialized agent for Callbreak mobile experience - touch, PWA, gestures, performance.

## Expertise Areas
- **Touch Interactions** - Tap, long-press, swipe, drag-drop
- **PWA** - Service workers, offline, install prompts, app manifest
- **Mobile Performance** - Battery, memory, 60fps animations
- **Viewport/Zoom** - Prevent zoom on input, safe areas
- **Gestures** - Swipe to play, pinch zoom (disable), pull-to-refresh

## Current Mobile Support
```css
/* main.css - Mobile breakpoints */
@media (max-width: 768px) { /* tablet */ }
@media (max-width: 600px) { /* mobile large */ }
@media (max-width: 480px) { /* mobile */ }

/* Touch targets minimum 44x44px */
.bid-btn { min-width: 44px; min-height: 44px; }
.card { min-width: 44px; min-height: 60px; }
.btn { min-height: 44px; }

/* Prevent zoom on iOS inputs */
input[type="number"] { font-size: 16px; }

/* Safe area insets */
.game-board { padding-bottom: env(safe-area-inset-bottom); }
```

## Touch Interaction Improvements Needed

### 1. Card Selection (Current: Click Only)
```javascript
// GameBoard.js - Add touch support
_renderHand(playerIndex, hand, selectable, faceUp) {
  hand.forEach(card => {
    const el = this.cardRenderer.createCardElement(card, { faceUp, selectable });
    
    if (selectable && playerIndex === 0) {
      // Mouse
      el.addEventListener('click', () => this._onCardClick(card));
      
      // Touch - prevent double-tap zoom
      let touchStart = 0;
      el.addEventListener('touchstart', (e) => {
        touchStart = Date.now();
        e.preventDefault(); // Prevent scroll/zoom
      }, { passive: false });
      
      el.addEventListener('touchend', (e) => {
        if (Date.now() - touchStart < 300) {
          this._onCardClick(card);
        }
      });
    }
  });
}
```

### 2. Swipe to Play Card
```javascript
// GameBoard.js - Swipe gesture for card play
let swipeStartX = 0, swipeStartY = 0;
const handArea = document.querySelector('.player-bottom .hand-area');

handArea.addEventListener('touchstart', (e) => {
  swipeStartX = e.touches[0].clientX;
  swipeStartY = e.touches[0].clientY;
}, { passive: true });

handArea.addEventListener('touchend', (e) => {
  const dx = e.changedTouches[0].clientX - swipeStartX;
  const dy = e.changedTouches[0].clientY - swipeStartY;
  
  // Swipe up to play (threshold: 50px)
  if (dy < -50 && Math.abs(dx) < 50) {
    const selected = document.querySelector('.player-bottom .card.selected');
    if (selected) selected.click();
  }
}, { passive: true });
```

### 3. Pull-to-Refresh (New Game)
```javascript
// main.js - Pull to refresh for new game
let pullStartY = 0;
document.addEventListener('touchstart', (e) => {
  if (window.scrollY === 0) pullStartY = e.touches[0].clientY;
}, { passive: true });

document.addEventListener('touchmove', (e) => {
  if (pullStartY && e.touches[0].clientY - pullStartY > 100) {
    // Show pull indicator
  }
}, { passive: true });

document.addEventListener('touchend', () => {
  if (pullStartY && window.scrollY === 0) {
    // Trigger new game
    pullStartY = 0;
  }
});
```

## PWA Implementation

### Manifest
```json
// public/manifest.json
{
  "name": "Callbreak",
  "short_name": "Callbreak",
  "description": "Trick-taking card game for 4 players",
  "start_url": "/src/",
  "display": "standalone",
  "orientation": "portrait",
  "background_color": "#0f172a",
  "theme_color": "#2dd4bf",
  "icons": [
    { "src": "/icon-72.png", "sizes": "72x72", "type": "image/png" },
    { "src": "/icon-96.png", "sizes": "96x96", "type": "image/png" },
    { "src": "/icon-128.png", "sizes": "128x128", "type": "image/png" },
    { "src": "/icon-144.png", "sizes": "144x144", "type": "image/png" },
    { "src": "/icon-152.png", "sizes": "152x152", "type": "image/png" },
    { "src": "/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any maskable" },
    { "src": "/icon-384.png", "sizes": "384x384", "type": "image/png" },
    { "src": "/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any maskable" }
  ],
  "categories": ["games", "entertainment"],
  "screenshots": [
    { "src": "/screenshot-mobile.png", "sizes": "390x844", "type": "image/png", "form_factor": "narrow" },
    { "src": "/screenshot-desktop.png", "sizes": "1280x720", "type": "image/png", "form_factor": "wide" }
  ]
}
```

### Service Worker
```javascript
// public/sw.js
const CACHE = 'callbreak-v1';
const ASSETS = [
  '/src/', '/src/index.html', '/src/main.js',
  '/src/styles/main.css', '/src/styles/cards.css',
  '/src/styles/animations.css'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => 
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  e.respondWith(
    caches.match(e.request).then((cached) => 
      cached || fetch(e.request).then((resp) => {
        if (resp.ok) {
          const copy = resp.clone();
          caches.open(CACHE).then((cache) => cache.put(e.request, copy));
        }
        return resp;
      })
    )
  );
});
```

### Install Prompt
```javascript
// main.js - PWA install prompt
let deferredPrompt;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  showInstallButton();
});

async function showInstallButton() {
  const btn = document.createElement('button');
  btn.textContent = '📱 Install App';
  btn.className = 'btn btn-primary install-btn';
  btn.onclick = async () => {
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') btn.remove();
    deferredPrompt = null;
  };
  document.querySelector('.menu-buttons').appendChild(btn);
}
```

## Mobile Performance

### Animation Optimization
```css
/* Use transform/opacity only (GPU accelerated) */
.card.selected { transform: translateY(-20px); }
.bidding-ui.show { transform: translateX(-50%) translateY(0); }

/* Avoid layout thrashing */
.player-area { will-change: transform; }

/* Reduce paint area */
.hand-area { contain: layout style paint; }
```

### Memory Management
```javascript
// Clean up event listeners on page hide
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    // Pause animations, save state
    gameState?.save?.();
  }
});
```

## Testing Checklist
- [ ] **Touch Targets** - All buttons ≥44x44px
- [ ] **No Double-Tap Zoom** - `touchstart` preventDefault on cards
- [ ] **Swipe Gestures** - Swipe up to play card
- [ ] **Safe Areas** - Content not under notch/home indicator
- [ ] **Orientation** - Portrait primary, landscape works
- [ ] **PWA Install** - Prompt appears, installs correctly
- [ ] **Offline** - Game playable offline (after first load)
- [ ] **Performance** - 60fps on 5-year-old phone
- [ ] **Battery** - No wake locks, minimal CPU when backgrounded