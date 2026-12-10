import { test,expect } from '@playwright/test';
import { login } from '../fixtures/api';
test('USER cannot enter challenge administration', async ({page}) => {
  await login(page);
  await page.goto('/#/admin/retos');
  await expect(page.getByRole('heading', {name:'Sin permiso'})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Administrar retos'})).toHaveCount(0);
});
