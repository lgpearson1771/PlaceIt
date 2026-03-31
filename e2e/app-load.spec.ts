import { test, expect } from '@playwright/test';

test.describe('App load', () => {
  test('page loads with correct title', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle('PlaceIt — Floor Plan Editor');
  });

  test('toolbar is visible with PlaceIt brand', async ({ page }) => {
    await page.goto('/');
    const toolbar = page.locator('header');
    await expect(toolbar).toBeVisible();
    await expect(toolbar.getByText('PlaceIt')).toBeVisible();
  });

  test('upload prompt shows hero text', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Design your space')).toBeVisible();
  });

  test('furniture sidebar is visible', async ({ page }) => {
    await page.goto('/');
    const sidebar = page.locator('aside');
    await expect(sidebar).toBeVisible();
    await expect(sidebar.getByText('Furniture', { exact: true })).toBeVisible();
  });

  test('3D Preview panel is visible', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('3D Preview', { exact: true })).toBeVisible();
  });
});
