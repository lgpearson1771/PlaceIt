import { test, expect } from '@playwright/test';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FIXTURE = path.resolve(__dirname, 'fixtures', 'test-floorplan.png');

test.describe('Copy / Paste / Duplicate', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    const fileInput = page.locator('input[type="file"]').first();
    await fileInput.setInputFiles(FIXTURE);
    await expect(page.locator('canvas').first()).toBeVisible({ timeout: 10000 });
  });

  test('Ctrl+C then Ctrl+V does not crash the app', async ({ page }) => {
    // Place furniture by clicking a card
    await page.locator('aside').getByRole('button', { name: /3-Seat Sofa/ }).click();
    // Copy then paste
    await page.keyboard.press('Control+c');
    await page.keyboard.press('Control+v');
    // App should still be responsive
    await expect(page.locator('canvas').first()).toBeVisible();
    await expect(page.getByText('PlaceIt')).toBeVisible();
  });

  test('Ctrl+D duplicates without crashing', async ({ page }) => {
    await page.locator('aside').getByRole('button', { name: /Armchair/ }).click();
    await page.keyboard.press('Control+d');
    await expect(page.locator('canvas').first()).toBeVisible();
    await expect(page.getByText('PlaceIt')).toBeVisible();
  });

  test('Ctrl+V with nothing copied does not crash', async ({ page }) => {
    // No furniture placed — just press paste
    await page.keyboard.press('Control+v');
    await expect(page.locator('canvas').first()).toBeVisible();
    await expect(page.getByText('PlaceIt')).toBeVisible();
  });
});
