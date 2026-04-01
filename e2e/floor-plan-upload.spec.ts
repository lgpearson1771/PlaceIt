import { test, expect } from '@playwright/test';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FIXTURE = path.resolve(__dirname, 'fixtures', 'test-floorplan.png');

test.describe('Floor plan upload', () => {
  async function uploadFloorPlan(page: import('@playwright/test').Page) {
    // Use the accept-attributed file input in the AppShell (toolbar upload)
    const fileInput = page.locator('input[type="file"][accept*="image/png"]').first();
    await fileInput.setInputFiles(FIXTURE);
  }

  test('upload image via hidden file input', async ({ page }) => {
    await page.goto('/');
    // The hero upload prompt should be visible before upload
    await expect(page.getByText('Design your space')).toBeVisible();

    await uploadFloorPlan(page);

    // After upload, the hero prompt should disappear
    await expect(page.getByText('Design your space')).toBeHidden({ timeout: 10000 });
  });

  test('canvas appears after upload', async ({ page }) => {
    await page.goto('/');
    await uploadFloorPlan(page);

    // Wait for the Konva canvas or any canvas to appear (floor plan loaded)
    // The 3D preview already has a canvas, so check specifically for the editor area
    await expect(page.locator('canvas').first()).toBeVisible({ timeout: 10000 });
  });

  test('remove floor plan button appears after upload', async ({ page }) => {
    await page.goto('/');
    await uploadFloorPlan(page);

    // Wait for the editor to render, then check for Remove button
    await expect(page.getByText('Design your space')).toBeHidden({ timeout: 10000 });
    // Use icon-specific selector to avoid matching the toolbar "Remove furniture" clean button
    await expect(page.locator('button:has(svg.lucide-trash-2)')).toBeVisible({ timeout: 10000 });
  });
});
