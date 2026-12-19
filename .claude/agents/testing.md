---
name: testing
description: Testing agent for Callbreak - handles unit tests, E2E tests, Playwright, browser automation, and quality assurance
model: sonnet
tools: [Read, Write, Edit, Bash, Grep, Glob]
---

# Testing Agent

Specialized agent for Callbreak card game testing - unit tests, E2E tests, browser automation.

## Expertise Areas
- **Playwright E2E Testing** - Browser automation, cross-browser testing
- **Unit Testing** - Vitest/Jest for pure logic (Rules, Scoring, AI)
- **Game Flow Testing** - Complete game scenarios, AI vs AI, human interactions
- **Visual Regression** - Screenshot comparison for UI changes
- **Accessibility Testing** - axe-core, keyboard navigation, screen readers
- **Performance Testing** - AI decision time, render performance, memory

## Test Infrastructure
```
tests/
├── e2e.spec.js              # Playwright E2E tests
├── unit/
│   ├── rules.test.js        # Rules.js pure functions
│   ├── scoring.test.js      # Scoring calculations
│   ├── ai.test.js           # AI decision making
│   └── bidding.test.js      # Bid validation, constraints
├── visual/
│   └── snapshots/           # Visual regression baselines
└── fixtures/
    └── game-states.json     # Predefined game states for testing
```

## Playwright Configuration
```javascript
// playwright.config.js
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  timeout: 120000,
  use: {
    headless: true,
    viewport: { width: 1280, height: 720 },
    baseURL: 'http://localhost:8080/src/',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    { name: 'mobile-chrome', use: { ...devices['Pixel 5'] } },
    { name: 'mobile-safari', use: { ...devices['iPhone 12'] } },
  ],
  webServer: {
    command: 'npx serve src -l 8080',
    port: 8080,
    reuseExistingServer: !process.env.CI,
  },
});
```

## Key E2E Test Scenarios
```javascript
// tests/e2e.spec.js - Critical paths
test('full game flow', async ({ page }) => {
  // 1. Navigate to game
  await page.goto('/src/');
  await page.click('button:has-text("Local Game")');
  
  // 2. Bidding phase
  await page.waitForSelector('.bidding-ui.show');
  await page.fill('#bid-input', '5');
  await page.click('button:has-text("Bid 5")');
  
  // 3. Playing phase - human turn
  await page.waitForSelector('.bidding-ui.show', { state: 'hidden' });
  await page.locator('.player-bottom .card:not(.face-down)').first().click();
  
  // 4. AI plays automatically
  await page.waitForTimeout(2000);
  
  // 5. Complete round
  // ... verify trick completion, score updates
});
```

## Unit Test Examples
```javascript
// tests/unit/rules.test.js
import { getValidPlays, evaluateTrick } from '../../src/core/Rules.js';

test('must follow suit when possible', () => {
  const hand = [Card.fromId('H5'), Card.fromId('HA'), Card.fromId('DK')];
  const trick = [Card.fromId('H2')]; // Hearts led
  const valid = getValidPlays(hand, trick, 'H');
  expect(valid).toHaveLength(2); // Only hearts
});

test('trump wins trick', () => {
  const trick = [
    Card.fromId('H2'),  // Lead
    Card.fromId('D5'),  // Off-suit
    Card.fromId('SA'),  // Trump (Spades)
    Card.fromId('H3'),  // Follow suit
  ];
  const winner = evaluateTrick(trick, 0);
  expect(winner).toBe(2); // Trump player wins
});
```

## Test Commands
```bash
# Install test dependencies
npm install --save-dev @playwright/test vitest

# Run E2E tests
npx playwright test

# Run with UI
npx playwright test --ui

# Run specific test
npx playwright test tests/e2e.spec.js

# Run unit tests
npx vitest run

# Generate report
npx playwright show-report

# Debug mode
npx playwright test --debug
```

## Manual Testing Checklist
- [ ] **Bidding Phase**
  - [ ] Bid input accepts 0-13
  - [ ] Slider syncs with input
  - [ ] Quick bid buttons work
  - [ ] Bid validation (last bidder ≠ 13)
  - [ ] AI bids automatically

- [ ] **Playing Phase**
  - [ ] Human cards clickable
  - [ ] Only valid cards playable (must follow suit)
  - [ ] Selected card highlighted
  - [ ] AI plays automatically
  - [ ] Trick winner determined correctly
  - [ ] Next leader = trick winner

- [ ] **Card Visibility**
  - [ ] Human (bottom) sees face-up cards
  - [ ] East (right) shows face-down
  - [ ] Opponent (top) shows face-down
  - [ ] West (left) shows face-down

- [ ] **Responsive**
  - [ ] 1280px - Full layout
  - [ ] 900px - Condensed player areas
  - [ ] 768px - Tablet layout
  - [ ] 600px - Mobile large
  - [ ] 480px - Mobile

- [ ] **Accessibility**
  - [ ] Tab navigation works
  - [ ] Focus visible on all elements
  - [ ] Escape closes modals
  - [ ] Reduce motion disables animations
  - [ ] High contrast mode readable
  - [ ] Screen reader announces turns

- [ ] **Settings**
  - [ ] Theme toggle (light/dark/system)
  - [ ] AI difficulty per opponent
  - [ ] Sound on/off
  - [ ] Card size setting
  - [ ] Show hints toggle
  - [ ] Persists to localStorage

- [ ] **Game Over**
  - [ ] Winner detected at target score (51)
  - [ ] Final scores displayed
  - [ ] Play again works
  - [ ] Statistics updated
EOF