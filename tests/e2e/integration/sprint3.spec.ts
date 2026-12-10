import { randomUUID } from 'node:crypto';
import { test, expect, type Page } from '@playwright/test';

const issuer = process.env.E2E_OIDC_AUTHORITY;
if (!issuer) throw new Error('E2E_OIDC_AUTHORITY is required for real stack testing.');
const identity = new URL(issuer);

async function signIn(page: Page, username: string, password: string) {
  await page.goto('/#/login');
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page).toHaveURL(url => url.origin === identity.origin);
  await page.locator('#username').fill(username);
  await page.locator('#password').fill(password);
  await page.locator('#kc-login').click();
  await expect(page.getByRole('button', { name: 'Cerrar sesión' })).toBeVisible();
}

test('registration, PKCE login, consent, real audio upload, scoring and history', async ({ page }) => {
  test.setTimeout(90_000);
  const username = 'e2e-' + randomUUID();
  const password = randomUUID() + '!Aa9';
  await page.goto('/#/registro');
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(page).toHaveURL(url => url.origin === identity.origin);
  await page.locator('#firstName').fill('Synthetic');
  await page.locator('#lastName').fill('Learner');
  await page.locator('#email').fill(username + '@example.test');
  await page.locator('#username').fill(username);
  await page.locator('#password').fill(password);
  await page.locator('#password-confirm').fill(password);
  await page.locator('form input[type="submit"]').click();
  await expect(page.getByRole('button', { name: 'Cerrar sesión' })).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page.getByRole('link', { name: 'Iniciar sesión' })).toBeVisible();
  await signIn(page, username, password);
  await page.goto('/#/admin/retos');
  await expect(page.getByRole('heading', { name: 'Sin permiso' })).toBeVisible();
  await page.goto('/#/retos/intro/grabar');
  const permit = page.getByRole('button', { name: 'Permitir micrófono' });
  await expect(permit).toBeDisabled();
  await page.getByRole('checkbox', { name: 'Acepto que mi voz se grabe para recibir retroalimentación' }).check();
  await permit.click();
  const timer = page.getByRole('timer', { name: 'Tiempo restante' });
  const timerSeconds = async () => {
    const [minutes, seconds] = (await timer.innerText()).split(':').map(Number);
    return minutes * 60 + seconds;
  };
  const initialSeconds = await timerSeconds();
  await page.getByRole('button', { name: 'Comenzar a grabar' }).click();
  await expect.poll(timerSeconds).toBeLessThanOrEqual(initialSeconds - 3);
  await page.getByRole('button', { name: 'Detener grabación' }).click();
  const send = page.getByRole('button', { name: 'Enviar grabación' });
  await expect(send).toBeEnabled();
  await send.click();
  await page.getByRole('dialog', { name: 'Grabación corta' }).getByRole('button', { name: 'Confirmar envío' }).click();
  await expect(page).toHaveURL(/#\/intentos\/[0-9a-f-]+/);
  const resultPath = new URL(page.url()).hash;
  await expect(page.getByRole('progressbar', { name: 'Puntaje total' })).toBeVisible({ timeout: 30_000 });
  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: 'Historial' }).click();
  await expect(page.getByRole('heading', { name: 'Historial', exact: true })).toBeVisible();
  await expect(page.locator('a[href="' + resultPath + '"]')).toBeVisible();
});

test('ADMIN can open the real challenge administration screen', async ({ page }) => {
  const user = process.env.E2E_ADMIN_USER;
  const password = process.env.E2E_ADMIN_PASSWORD;
  if (!user || !password) throw new Error('Synthetic E2E_ADMIN_USER and E2E_ADMIN_PASSWORD are required.');
  await signIn(page, user, password);
  await page.goto('/#/admin/retos');
  await expect(page.getByRole('heading', { name: 'Administrar retos' })).toBeVisible();
});
