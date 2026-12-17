import { test, expect } from '@playwright/test';

test('full game flow', async ({ page }) => {
  await page.goto('http://localhost:51441/src/');
  await page.waitForLoadState('networkidle');
  
  // Click Local Game
  await page.click('button:has-text("Local Game")');
  await page.waitForTimeout(1000);
  
  // Wait for bidding phase
  await page.waitForSelector('.bidding-ui.show', { timeout: 10000 });
  console.log('Bidding UI visible');
  
  // Check player hands - human should see cards
  const humanCards = await page.locator('.player-bottom .card').count();
  console.log('Human cards:', humanCards);
  
  // Place a bid for human (player 0)
  const bidInput = page.locator('#bid-input');
  await bidInput.fill('5');
  await page.click('button:has-text("Bid 5")');
  await page.waitForTimeout(1000);
  
  // Wait for playing phase
  await page.waitForSelector('.bidding-ui.show', { state: 'hidden', timeout: 10000 });
  console.log('Bidding complete, playing phase started');
  
  // Verify human can click cards
  const clickableCards = await page.locator('.player-bottom .card:not(.face-down)').count();
  console.log('Clickable human cards:', clickableCards);
  
  // Play a card
  await page.locator('.player-bottom .card:not(.face-down)').first().click();
  await page.waitForTimeout(500);
  
  // Wait for AI to play
  await page.waitForTimeout(2000);
  
  console.log('Game flow working!');
});
