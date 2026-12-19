---
name: frontend-dev
description: Frontend development workflow for Callbreak - UI components, CSS, accessibility, responsive design
---

# Frontend Development Skill

## When to Use
- UI bug fixes (card visibility, click handlers, bidding overlap)
- Responsive design issues
- Accessibility improvements
- Theme/styling changes
- New UI components or modifications

## Workflow

### 1. Understand the Issue
```
Read relevant files:
- src/ui/GameBoard.js (board, hands, cards)
- src/ui/BiddingUI.js (bidding interface)
- src/ui/Scoreboard.js (scores, history)
- src/ui/SettingsPanel.js (settings modal)
- src/styles/main.css (design system, responsive)
- src/index.html (structure, skip links)
```

### 2. Diagnose
- Check browser console for errors
- Verify CSS selectors match HTML
- Test at all breakpoints (1100, 900, 768, 600, 480px)
- Check accessibility: tab order, focus styles, ARIA

### 3. Implement Fix
Follow existing patterns:
- Use CSS custom properties for colors/spacing
- Add `step=1` to number inputs for integers
- Use `pointer-events: none` on overlays, `auto` on interactive children
- Add `.reduce-motion` guards for animations
- Include `focus-visible` styles for all interactive elements

### 4. Verify
- Manual test in browser
- Check responsive at all breakpoints
- Verify keyboard navigation
- Test with reduce-motion enabled
- Test high-contrast mode

## Common Patterns

### Card Click Handler (GameBoard.js)
```javascript
_renderHand(playerIndex, hand, selectable = false, faceUp = true) {
  // faceUp: playerIndex === 0 only for human
  // selectable: only for human on their turn in PLAYING phase
  // Click handlers attached in _renderAllHands()
}
```

### Bidding UI Visibility (main.css)
```css
.bidding-ui {
  opacity: 0; visibility: hidden; transform: translateY(50px);
  pointer-events: auto; /* Only when .show class added */
}
.bidding-ui.show { opacity: 1; visibility: visible; transform: translateY(0); }
```

### Responsive Breakpoints
```css
@media (max-width: 1100px) { /* desktop large */ }
@media (max-width: 900px)  { /* desktop */ }
@media (max-width: 768px)  { /* tablet */ }
@media (max-width: 600px)  { /* mobile large */ }
@media (max-width: 480px)  { /* mobile */ }
```

### Accessibility
```css
.reduce-motion * { animation: none !important; transition: none !important; }
*:focus-visible { outline: 2px solid var(--accent-primary); outline-offset: 2px; }
.skip-link { position: absolute; top: -100%; left: 50%; transform: translateX(-50%); }
.skip-link:focus { top: 1rem; }
```

## Debugging Commands
```bash
# Start server
npx serve src -l 8080

# Check for CSS issues
grep -n "pointer-events\|z-index\|opacity" src/styles/main.css

# Verify HTML structure
grep -n "id=\|class=" src/index.html
```