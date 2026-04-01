import { test, expect } from '@playwright/test';

test.describe('Collision detection smoke test', () => {
  test('placing two furniture items at the same position does not crash', async ({ page }) => {
    await page.goto('/');
    const sidebar = page.locator('aside');

    // Click "Armchair" twice to place two items at the default position
    const armchairCard = sidebar.getByRole('button', { name: /Armchair/ });
    await expect(armchairCard).toBeVisible();
    await armchairCard.click();
    await armchairCard.click();

    // The app should still be functional — sidebar and canvas are visible
    await expect(sidebar.getByText('Furniture', { exact: true })).toBeVisible();
  });
});
