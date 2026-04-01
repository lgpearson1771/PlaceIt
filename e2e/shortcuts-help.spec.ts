import { test, expect } from '@playwright/test';

test.describe('Shortcuts help panel', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('help button exists in toolbar', async ({ page }) => {
    const helpBtn = page.locator('header button', { has: page.locator('svg') }).filter({ hasText: '' });
    // Find via tooltip
    const btn = page.getByRole('button', { name: /keyboard shortcuts/i });
    await expect(btn).toBeVisible();
  });

  test('clicking help button opens the shortcuts modal', async ({ page }) => {
    const btn = page.getByRole('button', { name: /keyboard shortcuts/i });
    await btn.click();
    await expect(page.getByRole('heading', { name: 'Keyboard Shortcuts' })).toBeVisible();
  });

  test('modal contains expected shortcut entries', async ({ page }) => {
    const btn = page.getByRole('button', { name: /keyboard shortcuts/i });
    await btn.click();

    await expect(page.getByText('Undo')).toBeVisible();
    await expect(page.getByText('Redo')).toBeVisible();
    await expect(page.getByText('Copy selected')).toBeVisible();
  });

  test('pressing Escape closes the modal', async ({ page }) => {
    const btn = page.getByRole('button', { name: /keyboard shortcuts/i });
    await btn.click();
    await expect(page.getByRole('heading', { name: 'Keyboard Shortcuts' })).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.getByRole('heading', { name: 'Keyboard Shortcuts' })).not.toBeVisible();
  });
});
