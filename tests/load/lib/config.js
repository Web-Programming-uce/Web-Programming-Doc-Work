import { check } from 'k6';
export const base = (__ENV.BASE_URL || 'http://127.0.0.1:8081').replace(/\/$/, '') + '/api/v1';
export const headers = __ENV.TOKEN ? {Authorization: 'Bearer ' + __ENV.TOKEN} : {};
export function thresholds(ms) {
  return {http_req_failed: ['rate<0.01'], http_req_duration: ['p(95)<'+ms], checks: ['rate==1']};
}
export function validCatalog(response) {
  return check(response, {'three ES challenges of 60–90 seconds': r => {
    if (r.status !== 200) return false;
    const list = r.json();
    return Array.isArray(list) && list.length === 3 && list.every(c =>
      typeof c.id === 'string' && typeof c.title === 'string' && typeof c.description === 'string'
      && c.language === 'ES' && Number.isInteger(c.durationSeconds) && c.durationSeconds >= 60 && c.durationSeconds <= 90);
  }});
}
