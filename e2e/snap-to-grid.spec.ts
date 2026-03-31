import { test, expect } from '@playwright/test';

test.describe('Snap-to-grid', () => {
  test('grid toggle button works and app remains stable', async ({ page }) => {
    await page.goto('/');

    // The grid toggle is an icon-only button with the Grid3x3 icon
    const gridToggle = page.locator('header button:has(svg.lucide-grid-3x3)');
    await expect(gridToggle).toBeVisible();

    // Toggle grid off then on — app should not crash
    await gridToggle.click();
    await gridToggle.click();

    // Sidebar should still be visible (app didn't crash)
    const sidebar = page.locator('aside');
    await expect(sidebar.getByText('Furniture', { exact: true })).toBeVisible();
  });

  test('placing furniture with grid enabled does not crash', async ({ page }) => {
    await page.goto('/');

    // Ensure grid is visible (default is on)
    const gridToggle = page.locator('header button:has(svg.lucide-grid-3x3)');
    await expect(gridToggle).toBeVisible();

    // Click a furniture card to place it
    const sidebar = page.locator('aside');
    const sofaCard = sidebar.getByText('3-Seat Sofa').first();
    await expect(sofaCard).toBeVisible();
    await sofaCard.click();

    // App should remain functional
    await expect(sidebar.getByText('Furniture', { exact: true })).toBeVisible();
  });
});
