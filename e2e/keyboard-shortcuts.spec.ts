import { test, expect } from '@playwright/test';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FIXTURE = path.resolve(__dirname, 'fixtures', 'test-floorplan.png');

test.describe('Keyboard shortcuts', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    // Upload a floor plan first
    const fileInput = page.locator('input[type="file"]').first();
    await fileInput.setInputFiles(FIXTURE);
    await expect(page.locator('canvas').first()).toBeVisible({ timeout: 10000 });
  });

  test('pressing Escape does not crash the app', async ({ page }) => {
    // Place furniture by clicking a card
    await page.locator('aside').getByRole('button', { name: /3-Seat Sofa/ }).click();
    // Press Escape to deselect
    await page.keyboard.press('Escape');
    // App should still be responsive
    await expect(page.locator('canvas').first()).toBeVisible();
    await expect(page.getByText('PlaceIt')).toBeVisible();
  });

  test('pressing R does not crash the app', async ({ page }) => {
    // Place furniture by clicking a card
    await page.locator('aside').getByRole('button', { name: /Armchair/ }).click();
    // Press R to rotate
    await page.keyboard.press('r');
    // App should still be responsive
    await expect(page.locator('canvas').first()).toBeVisible();
    await expect(page.getByText('PlaceIt')).toBeVisible();
  });

  test('pressing Delete does not crash the app', async ({ page }) => {
    // Place furniture by clicking a card
    await page.locator('aside').getByRole('button', { name: /Coffee Table/ }).click();
    // Press Delete to remove
    await page.keyboard.press('Delete');
    // App should still be responsive
    await expect(page.locator('canvas').first()).toBeVisible();
    await expect(page.getByText('PlaceIt')).toBeVisible();
  });
});
