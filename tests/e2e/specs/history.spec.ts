import { test,expect } from '@playwright/test';
import { attempt,login } from '../fixtures/api';
test('history requests the next page', async ({page}) => {
  await login(page);
  await page.route(/\/api\/v1\/attempts(?:\?|$)/, route => {
    const params = new URL(route.request().url()).searchParams;
    const index = Number(params.get('page') ?? 0);
    const size = Number(params.get('size') ?? 10);
    const content = Array.from({length: index === 0 ? size : 1}, (_,i) => ({
      ...attempt,id: '30000000-0000-4000-8000-'+String(index*size+i).padStart(12,'0')
    }));
    return route.fulfill({json:{content,page:index,size,totalElements:size+1,totalPages:2}});
  });
  await page.goto('/#/historial');
  await expect(page.getByRole('heading',{name:'Historial'})).toBeVisible();
  const nav = page.getByRole('navigation',{name:'Paginación'});
  await Promise.all([page.waitForResponse(r => new URL(r.url()).searchParams.get('page')==='1'
    && r.url().includes('/api/v1/attempts')), nav.getByRole('button',{name:'Siguiente'}).click()]);
  await expect(nav.getByRole('button',{name:'Anterior'})).toBeEnabled();
});
