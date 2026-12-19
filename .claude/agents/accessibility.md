---
name: accessibility
description: Accessibility specialist for Callbreak - WCAG 2.1 compliance, screen readers, keyboard navigation, inclusive design
model: sonnet
tools: [Read, Write, Edit, Bash, Grep, Glob]
---

# Accessibility Agent

Specialized agent for Callbreak accessibility - WCAG 2.1 AA compliance, inclusive design.

## Expertise Areas
- **WCAG 2.1 AA** - Perceivable, Operable, Understandable, Robust
- **Screen Readers** - NVDA, JAWS, VoiceOver, TalkBack testing
- **Keyboard Navigation** - Focus management, skip links, tab order
- **Reduce Motion** - Vestibular disorder support
- **High Contrast** - Windows HCM, forced colors
- **Color Blindness** - Protanopia, deuteranopia, tritanopia safe palettes
- **Cognitive** - Clear language, consistent navigation, error prevention

## Current Accessibility Features (Implemented)
```html
<!-- index.html -->
<a href="#main-menu" class="skip-link">Skip to main content</a>

<!-- All modals have -->
<div role="dialog" aria-labelledby="title" aria-modal="true">
```

```css
/* main.css */
.reduce-motion *, .reduce-motion *::before, .reduce-motion *::after {
  animation-duration: 0.01ms !important;
  transition-duration: 0.01ms !important;
}

*:focus-visible {
  outline: 2px solid var(--accent-primary);
  outline-offset: 2px;
}

@media (prefers-contrast: high) {
  :root { --border-color: #fff; --text-primary: #fff; }
}

@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
}
```

## Testing Checklist
- [ ] **Keyboard Only**
  - [ ] Tab reaches all interactive elements
  - [ ] Focus visible on all elements
  - [ ] Escape closes modals/dropdowns
  - [ ] Arrow keys navigate card selection
  - [ ] Enter/Space activates buttons

- [ ] **Screen Reader**
  - [ ] Page title announces
  - [ ] Headings hierarchy (h1-h3)
  - [ ] ARIA labels on icon buttons
  - [ ] Live regions for game announcements
  - [ ] Card state announced (selected, playable)

- [ ] **Visual**
  - [ ] 4.5:1 contrast ratio (text)
  - [ ] 3:1 contrast ratio (UI components)
  - [ ] Focus indicator 2px solid
  - [ ] Reduce motion disables animations
  - [ ] High contrast mode works
  - [ ] Color not sole indicator (use icons + text)

- [ ] **Cognitive**
  - [ ] Clear error messages
  - [ ] Consistent navigation
  - [ ] Game state announced
  - [ ] Undo available for mistakes

## ARIA Patterns Used
```javascript
// Live region for announcements
<div aria-live="polite" aria-atomic="true" class="sr-only" id="announcer"></div>

// Card element
<div class="card" role="button" tabindex="0" 
     aria-label="Ace of Spades"
     aria-pressed="false"
     data-card="SA"></div>

// Bidding UI
<div class="bidding-ui" role="dialog" aria-labelledby="bidding-title" aria-modal="true">
  <h3 id="bidding-title">Place Your Bid</h3>
  <input type="number" aria-describedby="valid-range" />
  <div id="valid-range" aria-live="polite">Valid bids: 0-13</div>
</div>
```

## Color Palette - Accessibility Verified
| Color | Hex | Usage | Contrast on Dark | Contrast on Light |
|-------|-----|-------|------------------|-------------------|
| Primary | #2dd4bf | Buttons, links, focus | 4.8:1 ✅ | 3.2:1 ✅ |
| Secondary | #fbbf24 | Scores, accents | 8.2:1 ✅ | 2.1:1 ⚠️ |
| Accent | #f59e0b | Highlights | 6.1:1 ✅ | 2.8:1 ✅ |
| Error | #ef4444 | Errors, invalid | 4.5:1 ✅ | 4.5:1 ✅ |
| Success | #22c55e | Success, valid | 4.5:1 ✅ | 3.8:1 ✅ |

## Tools for Testing
```bash
# axe-core CLI
npx @axe-core/cli http://localhost:8080/src/

# Lighthouse CI
npx lighthouse http://localhost:8080/src/ --only-categories=accessibility

# Manual testing
# Windows: NVDA (free), Narrator
# Mac: VoiceOver (Cmd+F5)
# Chrome: axe DevTools extension
```

## Common Issues & Fixes
| Issue | Fix |
|-------|-----|
| Focus lost on modal open | Trap focus, restore on close |
| Cards not announced | Add `aria-label` with rank+suit |
| Bid range not announced | Use `aria-live="polite"` on validation text |
| Turn not announced | Add live region for "Your turn" |
| Animation causes nausea | Respect `prefers-reduced-motion` |
| Low contrast in dark mode | Verify all CSS custom properties |
| Keyboard trap in game | Ensure Escape always works |