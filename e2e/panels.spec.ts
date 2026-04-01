import { test, expect } from '@playwright/test';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FIXTURE = path.resolve(__dirname, 'fixtures', 'test-floorplan.png');

test.describe('Panel controls', () => {
  async function uploadFloorPlan(page: import('@playwright/test').Page) {
    const fileInput = page.locator('input[type="file"][accept*="image/png"]').first();
    await fileInput.setInputFiles(FIXTURE);
  }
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

  test('ruler toggle shows and hides ruler elements', async ({ page }) => {
    await page.goto('/');

    // Upload a floor plan first — rulers only render inside FloorPlanEditor
    await uploadFloorPlan(page);
    await expect(page.getByText('Design your space')).toBeHidden({ timeout: 10000 });

    // Wait for the editor canvas to be ready
    await expect(page.locator('canvas').first()).toBeVisible({ timeout: 10000 });

    // Rulers should be hidden by default
    await expect(page.getByTestId('horizontal-ruler')).not.toBeVisible();
    await expect(page.getByTestId('vertical-ruler')).not.toBeVisible();

    // Click the ruler toggle button
    const rulerToggle = page.locator('header button:has(svg.lucide-ruler)');
    await rulerToggle.click();

    // Rulers should now be visible
    await expect(page.getByTestId('horizontal-ruler')).toBeVisible({ timeout: 5000 });
    await expect(page.getByTestId('vertical-ruler')).toBeVisible({ timeout: 5000 });

    // Toggle off
    await rulerToggle.click();
    await expect(page.getByTestId('horizontal-ruler')).not.toBeVisible();
    await expect(page.getByTestId('vertical-ruler')).not.toBeVisible();
  });
});
