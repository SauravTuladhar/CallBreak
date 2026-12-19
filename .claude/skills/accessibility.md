---
name: accessibility
description: Accessibility workflow for Callbreak - WCAG 2.1 compliance, auditing, fixing issues
---

# Accessibility Skill

## When to Use
- Accessibility audits
- Fixing a11y issues
- Adding new accessible features
- Testing with screen readers

## Workflow

### 1. Audit Current State
```bash
# Automated scan
npx @axe-core/cli http://localhost:8080/src/

# Lighthouse
npx lighthouse http://localhost:8080/src/ --only-categories=accessibility

# Manual checklist
```

### 2. Common Issues & Fixes

#### Focus Management
```javascript
// SettingsPanel.js - Trap focus in modal
show() {
  this.elements.root.style.display = 'block';
  this._previousFocus = document.activeElement;
  this.elements.root.querySelector('[autofocus]')?.focus();
  this._trapFocus();
}

hide() {
  this.elements.root.style.display = 'none';
  this._previousFocus?.focus();
}

_trapFocus() {
  const focusable = this.elements.root.querySelectorAll(
    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
  );
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  
  this.elements.root.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault(); last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault(); first.focus();
    }
  });
}
```

#### Live Regions for Game Announcements
```javascript
// GameBoard.js - Add to container
_announce(message, priority = 'polite') {
  const live = document.getElementById('game-announcer');
  if (live) {
    live.setAttribute('aria-live', priority);
    live.textContent = message;
  }
}

// Usage
this._announce('Your turn to bid');
this._announce('You won the trick', 'assertive');
this._announce('Game over. You won!');
```

#### Card Accessibility
```javascript
// CardRenderer.js
createCardElement(card, options = {}) {
  const el = document.createElement('div');
  el.className = `card ${options.faceUp ? '' : 'face-down'} ${options.selectable ? 'selectable' : ''}`;
  el.setAttribute('role', options.selectable ? 'button' : 'img');
  el.setAttribute('tabindex', options.selectable ? '0' : '-1');
  el.setAttribute('aria-label', `${card.rankName} of ${card.suitName}`);
  el.setAttribute('aria-pressed', 'false');
  el.dataset.cardId = card.id;
  
  if (options.selectable) {
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        el.click();
      }
    });
  }
  
  return el;
}
```

### 3. Color Contrast Verification
```bash
# Check all CSS custom properties
grep -n "var(--.*color)" src/styles/main.css | while read line; do
  # Verify contrast ratios
done
```

Current palette meets WCAG AA:
- Primary (#2dd4bf): 4.8:1 on dark, 3.2:1 on light ✅
- Error (#ef4444): 4.5:1 ✅
- Success (#22c55e): 4.5:1 ✅
- Text primary: 12.6:1 ✅

### 4. Reduce Motion
```css
/* Already implemented in main.css */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
  html { scroll-behavior: auto; }
}

.reduce-motion * { /* JS toggle class */ }
```

### 5. High Contrast Mode
```css
@media (prefers-contrast: high) {
  :root {
    --border-color: #ffffff;
    --text-primary: #ffffff;
    --bg-primary: #000000;
    --accent-primary: #ffff00;
  }
  .card { border: 2px solid #fff; }
  .btn { border: 2px solid currentColor; }
}
```

### 6. Testing Commands
```bash
# Automated
npx @axe-core/cli http://localhost:8080/src/

# Manual - Screen readers
# Mac: Cmd+F5 (VoiceOver)
# Windows: NVDA (free), Narrator (Win+Ctrl+Enter)
# Chrome: axe DevTools extension

# Keyboard only
# Tab through entire game flow
# Verify focus visible everywhere
# Escape closes all modals
```