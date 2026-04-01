import { test, expect } from '@playwright/test';

test.describe('Accessibility foundations', () => {
  test('export modal has role="dialog" and aria-modal', async ({ page }) => {
    await page.goto('/');

    const exportBtn = page.locator('header').getByRole('button', { name: 'Export' });
    await expect(exportBtn).toBeVisible();
    await exportBtn.click();
    await expect(page.getByText('Export Project')).toBeVisible({ timeout: 5000 });

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute('aria-modal', 'true');
  });

  test('skip-to-content link is present and visible on focus', async ({ page }) => {
    await page.goto('/');

    const skipLink = page.locator('a[href="#main-content"]');
    await expect(skipLink).toBeAttached();

    // Tab to bring the skip link into focus
    await page.keyboard.press('Tab');
    await expect(skipLink).toBeFocused();
    await expect(skipLink).toBeVisible();
    await expect(skipLink).toHaveText('Skip to content');
  });

  test('main content area has id="main-content"', async ({ page }) => {
    await page.goto('/');
    const mainContent = page.locator('#main-content');
    await expect(mainContent).toBeAttached();
  });

  test('toolbar buttons have aria-labels', async ({ page }) => {
    await page.goto('/');

    // Check a sample of toolbar buttons
    await expect(page.locator('header').getByRole('button', { name: 'Upload floor plan image' })).toBeAttached();
    await expect(page.locator('header').getByRole('button', { name: 'Paste image URL' })).toBeAttached();
    await expect(page.locator('header').getByRole('button', { name: 'Toggle grid' })).toBeAttached();
    await expect(page.locator('header').getByRole('button', { name: 'Undo' })).toBeAttached();
    await expect(page.locator('header').getByRole('button', { name: 'Redo' })).toBeAttached();
  });
});
