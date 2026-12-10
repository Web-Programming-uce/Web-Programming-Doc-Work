import { test, expect } from '@playwright/test';
import { catalog, mockCatalog } from '../fixtures/api';
test('catalog lists three accessible challenges and fits the viewport', async ({page}) => {
  await mockCatalog(page);
  await page.goto('/');
  await expect(page.getByRole('region', {name: 'Retos disponibles'}).getByRole('status')).toHaveText('3 retos disponibles');
  await expect(page.getByRole('article')).toHaveCount(3);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
test('catalog recovers after a 503', async ({page}) => {
  let available = false;
  await page.route('**/api/v1/challenges', route => available
    ? route.fulfill({json: catalog}) : route.fulfill({status: 503}));
  await page.goto('/');
  await expect(page.getByRole('region', {name: 'Retos disponibles'}).getByRole('alert')).toContainText('No pudimos cargar los retos');
  available = true;
  await page.getByRole('button', {name: 'Reintentar'}).click();
  await expect(page.getByRole('article')).toHaveCount(3);
});
