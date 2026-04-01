import { test, expect } from '@playwright/test';

test.describe('Measurement tool', () => {
  test('measurement tool button exists in toolbar', async ({ page }) => {
    await page.goto('/');
    const button = page.locator('button[aria-label="Measure distance (M)"]');
    await expect(button).toBeVisible();
  });

  test('clicking measurement button activates tool (amber highlight)', async ({ page }) => {
    await page.goto('/');
    const button = page.locator('button[aria-label="Measure distance (M)"]');
    await button.click();
    // The button should have amber highlight class when active
    await expect(button).toHaveClass(/text-amber-400/);
  });

  test('clicking measurement button again deactivates tool', async ({ page }) => {
    await page.goto('/');
    const button = page.locator('button[aria-label="Measure distance (M)"]');
    await button.click();
    await expect(button).toHaveClass(/text-amber-400/);
    await button.click();
    await expect(button).not.toHaveClass(/text-amber-400/);
  });
});
