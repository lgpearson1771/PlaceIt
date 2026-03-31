import { test, expect } from '@playwright/test';

test.describe('Export modal', () => {
  // Helper to open the export modal reliably
  async function openExportModal(page: import('@playwright/test').Page) {
    const exportBtn = page.locator('header').getByRole('button', { name: 'Export' });
    await expect(exportBtn).toBeVisible();
    await exportBtn.click({ timeout: 10000 });
    await expect(page.getByText('Export Project')).toBeVisible({ timeout: 5000 });
  }

  test('clicking Export opens modal with title', async ({ page }) => {
    await page.goto('/');
    await openExportModal(page);
  });

  test('modal shows Export as PNG option', async ({ page }) => {
    await page.goto('/');
    await openExportModal(page);
    await expect(page.getByText('Export as PNG')).toBeVisible();
  });

  test('modal shows Export as JSON option', async ({ page }) => {
    await page.goto('/');
    await openExportModal(page);
    await expect(page.getByText('Export as JSON')).toBeVisible();
  });

  test('modal shows Export as SVG option', async ({ page }) => {
    await page.goto('/');
    await openExportModal(page);
    await expect(page.getByText('Export as SVG')).toBeVisible();
  });

  test('modal shows Export as PDF option', async ({ page }) => {
    await page.goto('/');
    await openExportModal(page);
    await expect(page.getByText('Export as PDF')).toBeVisible();
  });

  test('modal shows Import JSON option', async ({ page }) => {
    await page.goto('/');
    await openExportModal(page);
    await expect(page.getByText('Import JSON')).toBeVisible();
  });

  test('pressing Escape closes modal', async ({ page }) => {
    await page.goto('/');
    await openExportModal(page);

    await page.keyboard.press('Escape');
    await expect(page.getByText('Export Project')).toBeHidden();
  });

  test('clicking outside modal closes it', async ({ page }) => {
    await page.goto('/');
    await openExportModal(page);

    // Click the overlay backdrop — use a coordinate that's clearly outside the modal
    const viewport = page.viewportSize()!;
    await page.mouse.click(viewport.width - 5, viewport.height - 5);
    await expect(page.getByText('Export Project')).toBeHidden();
  });
});
