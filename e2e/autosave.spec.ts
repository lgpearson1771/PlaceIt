import { test, expect } from '@playwright/test';

test.describe('Auto-save', () => {
  test('app loads without auto-save errors', async ({ page }) => {
    await page.goto('/');
    // Verify the app loaded correctly — no crash from auto-save logic
    await expect(page.locator('header')).toBeVisible();
    await expect(page.getByText('PlaceIt')).toBeVisible();
  });

  test('app loads and can interact without auto-save breaking anything', async ({ page }) => {
    await page.goto('/');
    // Toggle grid to trigger some state change
    const gridBtn = page.getByLabel('Toggle grid');
    await gridBtn.click();
    // Verify no crash — page still functional
    await expect(page.getByText('PlaceIt')).toBeVisible();
  });
});
