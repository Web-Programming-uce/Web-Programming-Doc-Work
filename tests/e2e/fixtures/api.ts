import { expect, type Page } from '@playwright/test';

export const catalog = ['intro','project','interview'].map((id, i) => ({
  id, title: ['Preséntate','Defiende tu proyecto','Entrevista laboral'][i], description: 'Práctica oral',
  language: 'ES', durationSeconds: 75, active: true, difficulty: 'EASY', objective: 'PRESENTATION'
}));
export const attempt = {
  id: '30000000-0000-4000-8000-000000000001', challengeId: 'intro', language: 'ES',
  createdAt: '2026-12-01T12:00:00Z', status: 'CREATED'
};
export async function mockCatalog(page: Page) {
  await page.route('**/api/v1/challenges', route => route.fulfill({json: catalog}));
  await page.route('**/api/v1/challenges/intro', route => route.fulfill({json: catalog[0]}));
}
export async function login(page: Page) {
  await page.route('**/api/v1/me', route => route.fulfill({json: {
    id: 'learner', email: 'learner@example.test', displayName: 'Demo', roles: ['USER'], entitlement: 'FREE',
    preferences: { preferredLanguage: 'ES', audioRetentionDays: 7, weeklyReportOptIn: false }
  }}));
  await page.goto('/#/login');
  await page.getByLabel('Correo electrónico').fill('learner@example.test');
  await page.getByLabel('Contraseña').fill('synthetic-test');
  await page.getByRole('button', {name:'Iniciar sesión'}).click();
  await expect(page).not.toHaveURL(/#\/login$/);
}
