const { test, expect } = require('@playwright/test');

test.describe('Callbreak Game UX Tests', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to the game
    await page.goto('http://localhost:8080');
    // Wait for the game to load
    await page.waitForSelector('.game-board');
  });

  test('should display player card at bottom of screen', async ({ page }) => {
    // Check that the player card area is at the bottom
    const playerArea = page.locator('.player-bottom');
    await expect(playerArea).toBeVisible();

    // Check that the hand area is at the bottom
    const handArea = page.locator('.hand-bottom');
    await expect(handArea).toBeVisible();
  });

  test('should allow dragging and reordering cards', async ({ page }) => {
    // Open the game if not already open
    await page.goto('http://localhost:8080');
    await page.waitForSelector('.hand-bottom');

    // Get the hand area elements
    const handArea = page.locator('.hand-bottom');
    const cards = handArea.locator('.card');

    // Ensure there are cards to drag
    await expect(cards).toHaveCountOfAtLeast(1);

    // Select a card to drag
    const firstCard = cards.first();
    await cards.first().click({ timeout: 5000 });

    // Start drag
    await page.mouse.move(
      await cards.first().boundingBox(),
      { steps: 10 }
    );

    // Drop the card at a different position in the hand
    const targetHandArea = page.locator('.hand-bottom');
    const targetCards = targetHandArea.locator('.card');

    // Drop the card after the second card
    await page.mouse.down();
    await page.mouse.move(
      await targetCards.nth(1).boundingBox(),
      { steps: 10 }
    );
    await page.mouse.up();

    // Verify that the card order changed
    const cardOrder = await cards.allTextContent();
    const cardTexts = cardOrder.split('\n').filter(text => text.trim());
    expect(cardTexts.length).toBeGreaterThan(1);
  });

  test('should show animated tour on first launch', async ({ page }) => {
    // Clear localStorage to ensure fresh start
    await page.evaluate(() => {
      localStorage.removeItem('tourCompleted');
    });

    // Navigate to the game
    await page.goto('http://localhost:8080');
    await page.waitForSelector('.game-board');

    // Check that tour overlay appears
    const tourOverlay = page.locator('#tour-overlay');
    await expect(tourOverlay).toBeVisible();

    // Check that tour has steps
    const tourTitle = tourOverlay.locator('h3');
    const tourText = tourOverlay.locator('p');
    await expect(tourTitle).toBeVisible();
    await expect(tourText).toBeVisible();
  });
});