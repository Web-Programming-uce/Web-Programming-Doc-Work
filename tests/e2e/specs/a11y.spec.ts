import { test,expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { login, mockCatalog } from '../fixtures/api';
for (const theme of ['light','dark'] as const) {
  for (const [path,title] of [['/','Retos disponibles'],['/login','Iniciar sesión'],['/historial','Historial'],['/panel','Panel']]) {
    test(theme+' accessibility on '+path, async ({page}) => {
      await page.emulateMedia({colorScheme:theme});
      await mockCatalog(page);
      if (path==='/historial') await page.route(/\/api\/v1\/attempts\?/, route => route.fulfill({
        json:{content:[],page:0,size:10,totalElements:0,totalPages:0}
      }));
      if (path==='/panel') await page.route('**/api/v1/dashboard/summary', route => route.fulfill({
        json:{attemptsTotal:0,attemptsLast7Days:0,averageScore:null,bestScore:null,currentRank:null,
          scoreByDay:[],fillersPer100ByLanguage:[]}
      }));
      if (path==='/historial' || path==='/panel') await login(page);
      await page.goto('/#'+path);
      await expect(page.getByRole('heading',{name:title,exact:true})).toBeVisible();
      if (path==='/') await expect(page.getByRole('article')).toHaveCount(3);
      if (path==='/historial') await expect(page.getByText('No hay intentos para estos filtros.')).toBeVisible();
      if (path==='/panel') await expect(page.getByRole('heading',{name:'Progresión de puntajes'})).toBeVisible();
      const { violations } = await new AxeBuilder({page}).analyze();
      expect(violations.filter(v => ['serious','critical'].includes(v.impact ?? ''))).toEqual([]);
    });
  }
}
