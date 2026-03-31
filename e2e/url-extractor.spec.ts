import { test, expect } from '@playwright/test';

test.describe('URL extractor modal', () => {
  test('clicking paste URL button opens modal', async ({ page }) => {
    await page.goto('/');
    // The paste URL button is an icon-only button with the Link icon
    const pasteUrlBtn = page.locator('header button:has(svg.lucide-link)');
    await pasteUrlBtn.click();

    // Modal should open with "Import from URL" title
    await expect(page.getByText('Import from URL')).toBeVisible();
  });

  test('modal has URL input field', async ({ page }) => {
    await page.goto('/');
    const pasteUrlBtn = page.locator('header button:has(svg.lucide-link)');
    await pasteUrlBtn.click();

    await expect(page.getByPlaceholder('Paste an apartment listing URL…')).toBeVisible();
  });

  test('pressing Escape closes the URL modal', async ({ page }) => {
    await page.goto('/');
    const pasteUrlBtn = page.locator('header button:has(svg.lucide-link)');
    await pasteUrlBtn.click();
    await expect(page.getByText('Import from URL')).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.getByText('Import from URL')).toBeHidden();
  });
});
