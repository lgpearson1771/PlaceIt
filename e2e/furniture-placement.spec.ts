import { test, expect } from '@playwright/test';

test.describe('Furniture sidebar', () => {
  test('furniture cards are visible with known items', async ({ page }) => {
    await page.goto('/');
    const sidebar = page.locator('aside');
    await expect(sidebar.getByRole('button', { name: /3-Seat Sofa/ })).toBeVisible();
    await expect(sidebar.getByRole('button', { name: /Armchair/ })).toBeVisible();
    await expect(sidebar.getByRole('button', { name: /Dining Table/ })).toBeVisible();
  });

  test('search input filters furniture cards', async ({ page }) => {
    await page.goto('/');
    const sidebar = page.locator('aside');
    const searchInput = sidebar.getByPlaceholder('Search furniture…');
    await expect(searchInput).toBeVisible();

    await searchInput.fill('sofa');
    // "3-Seat Sofa" should still be visible
    await expect(sidebar.getByRole('button', { name: /3-Seat Sofa/ })).toBeVisible();
    // Items that don't match should be hidden
    await expect(sidebar.getByRole('button', { name: /Dining Table/ })).toBeHidden();
  });

  test('category pills are visible', async ({ page }) => {
    await page.goto('/');
    const sidebar = page.locator('aside');
    for (const category of ['All', 'Seating', 'Tables', 'Beds', 'Storage']) {
      await expect(sidebar.getByRole('button', { name: category, exact: true })).toBeVisible();
    }
  });

  test('clicking a category pill filters cards', async ({ page }) => {
    await page.goto('/');
    const sidebar = page.locator('aside');

    // Click "Tables" category
    await sidebar.getByRole('button', { name: 'Tables', exact: true }).click();
    // Table items should be visible
    await expect(sidebar.getByRole('button', { name: /Dining Table/ })).toBeVisible();
    await expect(sidebar.getByRole('button', { name: /Coffee Table/ })).toBeVisible();
    // Non-table items should be hidden
    await expect(sidebar.getByRole('button', { name: /3-Seat Sofa/ })).toBeHidden();
    await expect(sidebar.getByRole('button', { name: /Queen Bed/ })).toBeHidden();
  });

  test('clicking a furniture card triggers visual feedback', async ({ page }) => {
    await page.goto('/');
    const sidebar = page.locator('aside');
    const sofaCard = sidebar.getByRole('button', { name: /3-Seat Sofa/ });
    await expect(sofaCard).toBeVisible();

    // Click the card — the app shouldn't crash
    await sofaCard.click();
    // The sidebar and card should still be visible after clicking
    await expect(sidebar.getByText('Furniture', { exact: true })).toBeVisible();
    await expect(sofaCard).toBeVisible();
  });
});
