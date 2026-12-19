---
name: testing
description: Testing workflow for Callbreak - E2E, unit, visual regression, accessibility testing
---

# Testing Skill

## When to Use
- Writing new tests
- Debugging test failures
- Adding test coverage
- Setting up CI/CD testing

## Workflow

### 1. E2E Tests (Playwright)
```bash
# Install
npm install --save-dev @playwright/test

# Run
npx playwright test

# Debug
npx playwright test --debug

# UI mode
npx playwright test --ui
```

### 2. Unit Tests (Vitest)
```bash
# Install
npm install --save-dev vitest

# Run
npx vitest run

# Watch mode
npx vitest
```

### 3. Test Structure
```
tests/
├── e2e/
│   ├── game-flow.spec.js      # Full game scenarios
│   ├── bidding.spec.js        # Bidding phase
│   ├── playing.spec.js        # Card play, tricks
│   ├── ai.spec.js             # AI behavior
│   └── responsive.spec.js     # Breakpoint testing
├── unit/
│   ├── rules.test.js          # getValidPlays, evaluateTrick
│   ├── scoring.test.js        # Score calculations
│   ├── ai.test.js             # AI decisions
│   └── bidding.test.js        # Bid validation
└── fixtures/
    └── game-states.js         # Predefined states
```

### 4. Key Test Patterns

#### Game Flow Test
```javascript
// tests/e2e/game-flow.spec.js
test('complete round - human bids, plays, AI responds', async ({ page }) => {
  await page.goto('/src/');
  await page.click('button:has-text("Local Game")');
  
  // Bidding
  await page.waitForSelector('.bidding-ui.show');
  await page.fill('#bid-input', '5');
  await page.click('button:has-text("Confirm Bid")');
  
  // Playing - human turn
  await page.waitForSelector('.bidding-ui.show', { state: 'hidden' });
  const humanCards = page.locator('.player-bottom .card:not(.face-down)');
  await expect(humanCards).toHaveCount(13);
  await humanCards.first().click();
  
  // AI plays (wait for trick completion)
  await page.waitForTimeout(3000);
  
  // Verify trick completed
  await expect(page.locator('.center-trick .trick-cards .card')).toHaveCount(4);
});
```

#### Unit Test for Rules
```javascript
// tests/unit/rules.test.js
import { describe, it, expect } from 'vitest';
import { getValidPlays, evaluateTrick, Card } from '../../src/core/Rules.js';

describe('getValidPlays', () => {
  it('must follow suit when possible', () => {
    const hand = [Card.fromId('H5'), Card.fromId('HA'), Card.fromId('DK')];
    const trick = [Card.fromId('H2')];
    const valid = getValidPlays(hand, trick, 'H');
    expect(valid).toHaveLength(2);
    expect(valid.map(c => c.id)).toContain('H5');
    expect(valid.map(c => c.id)).toContain('HA');
  });

  it('any card when void in suit', () => {
    const hand = [Card.fromId('DK'), Card.fromId('CA')];
    const trick = [Card.fromId('H2')];
    const valid = getValidPlays(hand, trick, 'H');
    expect(valid).toHaveLength(2);
  });
});

describe('evaluateTrick', () => {
  it('highest card of led suit wins (no trump)', () => {
    const trick = [Card.fromId('H2'), Card.fromId('H5'), Card.fromId('HA'), Card.fromId('HK')];
    expect(evaluateTrick(trick, 0)).toBe(2); // HA wins
  });

  it('trump wins over non-trump', () => {
    const trick = [Card.fromId('H2'), Card.fromId('SA'), Card.fromId('HA'), Card.fromId('HK')];
    expect(evaluateTrick(trick, 0)).toBe(1); // SA (trump) wins
  });
});
```

#### AI Test
```javascript
// tests/unit/ai.test.js
import { MediumAI, HardAI } from '../../src/core/AI.js';

test('MediumAI makes valid bid', () => {
  const ai = new MediumAI();
  const hand = createTestHand(['HA', 'HK', 'HQ', 'SA', 'SK']); // Strong hand
  const gameState = createGameState({ bidding: [undefined, undefined, undefined, undefined] });
  const bid = ai.makeBid(hand, gameState);
  expect(bid).toBeGreaterThanOrEqual(0);
  expect(bid).toBeLessThanOrEqual(13);
});

test('HardAI follows suit when possible', () => {
  const ai = new HardAI();
  const hand = [Card.fromId('H5'), Card.fromId('HA')];
  const validPlays = [Card.fromId('H5'), Card.fromId('HA')];
  const gameState = createGameState({ currentTrick: [Card.fromId('H2')] });
  const card = ai.playCard(hand, validPlays, gameState);
  expect(card.suit).toBe('H');
});
```

### 5. Visual Regression (Optional)
```bash
# Install
npm install --save-dev @playwright/test pixelmatch

# Update snapshots
npx playwright test --update-snapshots
```

### 6. Accessibility Test
```bash
# Install
npm install --save-dev @axe-core/playwright

# Test
import { injectAxe, checkA11y } from '@axe-core/playwright';
test('accessibility', async ({ page }) => {
  await page.goto('/src/');
  await injectAxe(page);
  await checkA11y(page);
});
```

## CI Integration
```yaml
# .github/workflows/test.yml
name: Test
on: [push, pull_request]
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
```

## Debug Commands
```bash
# Run single test file
npx playwright test tests/e2e/game-flow.spec.js

# Run with headed browser
npx playwright test --headed

# Generate trace
npx playwright test --trace on

# View trace
npx playwright show-trace trace.zip
```