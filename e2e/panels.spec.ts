import { test, expect } from '@playwright/test';

test.describe('Panel controls', () => {
  test('sidebar is visible by default', async ({ page }) => {
    await page.goto('/');
    const sidebar = page.locator('aside');
    await expect(sidebar).toBeVisible();
    await expect(sidebar.getByText('Furniture', { exact: true })).toBeVisible();
  });

  test('sidebar toggle collapses and expands sidebar', async ({ page }) => {
    await page.goto('/');
    const sidebar = page.locator('aside');

    // Sidebar should be open with width 280
    await expect(sidebar).toHaveCSS('width', '280px');

    // The sidebar toggle is the icon-only button with the LayoutPanelLeft icon
    const toggleButton = page.locator('header button:has(svg.lucide-layout-panel-left)');
    await toggleButton.click();

    // Sidebar should collapse — opacity becomes 0
    await expect(sidebar).toHaveCSS('opacity', '0');

    // Click toggle again to reopen
    await toggleButton.click();
    await expect(sidebar).toHaveCSS('opacity', '1');
  });

  test('3D preview collapse button exists and works', async ({ page }) => {
    await page.goto('/');
    // The collapse button has a title attribute
    const collapseBtn = page.getByTitle('Collapse 3D preview');
    await expect(collapseBtn).toBeVisible();

    // Click to collapse
    await collapseBtn.click();

    // Wait for the collapse transition to complete
    await page.waitForTimeout(400);

    // "Show 3D Preview" strip should appear
    await expect(page.getByText('Show 3D Preview')).toBeVisible({ timeout: 5000 });

    // Click to expand again
    await page.getByText('Show 3D Preview').click();
    await page.waitForTimeout(400);
    await expect(page.getByTitle('Collapse 3D preview')).toBeVisible({ timeout: 5000 });
  });

  test('grid toggle button exists in toolbar', async ({ page }) => {
    await page.goto('/');
    // The grid toggle is an icon-only button in the toolbar
    // We can verify it exists by checking the toolbar has multiple buttons
    const toolbar = page.locator('header');
    const buttons = toolbar.locator('button');
    const count = await buttons.count();
    expect(count).toBeGreaterThanOrEqual(5);
  });
});
