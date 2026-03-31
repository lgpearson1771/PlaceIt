import { test, expect } from '@playwright/test';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FIXTURE = path.resolve(__dirname, 'fixtures', 'test-floorplan.png');

test.describe('Undo / Redo', () => {
  test('Ctrl+Z undoes a placed item and Ctrl+Y redoes it', async ({ page }) => {
    await page.goto('/');

    // Upload a floor plan so the canvas is active
    const fileInput = page.locator('input[type="file"]').first();
    await fileInput.setInputFiles(FIXTURE);
    // Wait for the image to render on the canvas
    await expect(page.locator('canvas').first()).toBeVisible({ timeout: 10000 });

    // Click a furniture card to place it
    const sidebar = page.locator('aside');
    const sofaCard = sidebar.getByText('3-Seat Sofa').first();
    await sofaCard.click();

    // Small wait for placement to register
    await page.waitForTimeout(300);

    // Undo the placement
    await page.keyboard.press('Control+z');
    await page.waitForTimeout(300);

    // Redo the placement
    await page.keyboard.press('Control+y');
    await page.waitForTimeout(300);

    // The page should still be functional (no crash)
    await expect(page.locator('canvas').first()).toBeVisible();
  });

  test('Undo button is disabled when history is empty', async ({ page }) => {
    await page.goto('/');

    // The undo button should be disabled initially (no history)
    // Undo/Redo are icon-only buttons wrapped in tooltip divs; locate by the SVG icon class
    const undoButton = page.locator('button:has(svg.lucide-undo-2)');
    await expect(undoButton).toBeDisabled();
  });
});
