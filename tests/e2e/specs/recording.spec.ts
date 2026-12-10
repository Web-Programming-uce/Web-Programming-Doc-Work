import { test, expect } from '@playwright/test';
import { attempt, login, mockCatalog } from '../fixtures/api';
const consent = 'Acepto que mi voz se grabe para recibir retroalimentación';
test.beforeEach(async ({page}) => {
  await mockCatalog(page);
  await login(page);
  await page.goto('/#/retos/intro/grabar');
});
test('consent gates microphone access and denial is explained', async ({page,context}) => {
  await context.clearPermissions();
  await page.evaluate(() => {
    navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('Denied','NotAllowedError'); };
  });
  const permit = page.getByRole('button',{name:'Permitir micrófono'});
  await expect(permit).toBeDisabled();
  await page.getByRole('checkbox',{name:consent}).check();
  await permit.click();
  await expect(page.getByText('No pudimos acceder al micrófono',{exact:false})).toBeVisible();
});
test('retries audio for the same attempt', async ({page}) => {
  const keys: (string | undefined)[] = [];
  let uploads = 0;
  await page.route('**/api/v1/attempts', route => {
    keys.push(route.request().headers()['idempotency-key']);
    return route.fulfill({status:201,json:attempt});
  });
  await page.route('**/attempts/' + attempt.id + '/audio', route => ++uploads === 1
    ? route.abort('failed') : route.fulfill({status:202,json:{id:attempt.id,status:'UPLOADED'}}));
  await page.route('**/attempts/' + attempt.id, route => route.fulfill({json:{...attempt,status:uploads >= 2 ? 'PROCESSING' : 'CREATED'}}));
  await page.getByRole('checkbox',{name:consent}).check();
  await page.getByRole('button',{name:'Permitir micrófono'}).click();
  await page.clock.install();
  await page.getByRole('button',{name:'Comenzar a grabar'}).click();
  await expect(page.getByRole('timer',{name:'Tiempo restante'})).toBeVisible();
  // Let the native MediaRecorder collect audio before advancing the page clock.
  await expect(page.getByRole('timer',{name:'Tiempo restante'})).not.toHaveText('01:15');
  await page.clock.fastForward(61000);
  await page.getByRole('button',{name:'Detener grabación'}).click();
  await page.getByRole('button',{name:'Enviar grabación'}).click();
  await expect.poll(() => uploads).toBe(2);
  expect(keys).toHaveLength(1);
  expect(keys[0]).toMatch(/^[a-f0-9-]{36}$/i);
});
