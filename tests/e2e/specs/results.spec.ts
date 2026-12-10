import { test,expect } from '@playwright/test';
import { attempt,login,mockCatalog } from '../fixtures/api';
test('review required offers another recording', async ({page}) => {
  await mockCatalog(page);
  await login(page);
  await page.route('**/attempts/'+attempt.id, route => route.fulfill({json:{...attempt,status:'REVIEW_REQUIRED'}}));
  await page.goto('/#/intentos/'+attempt.id);
  await expect(page.getByRole('heading',{name:'Resultados'})).toBeVisible();
  await expect(page.getByText('No pudimos evaluar tu audio')).toBeVisible();
  await expect(page.getByRole('link',{name:'Repetir'})).toHaveAttribute('href', /retos\/intro\/grabar$/);
  await expect(page.getByRole('progressbar',{name:'Puntaje total'})).toHaveCount(0);
});
