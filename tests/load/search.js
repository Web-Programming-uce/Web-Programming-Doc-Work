import http from 'k6/http';
import exec from 'k6/execution';
import { check,sleep } from 'k6';
import { base,headers,thresholds } from './lib/config.js';
export const options = {vus:3,duration:'20s',thresholds:thresholds(800)};
export function setup() {
  const probe = http.get(base+'/challenges/search?page=0',{headers});
  if (probe.status === 404) exec.test.abort('SKIPPED: search endpoint returned 404');
  if (probe.status !== 200) throw new Error('Search probe HTTP '+probe.status);
}
function pick(values) { return values[Math.floor(Math.random()*values.length)]; }
export default function () {
  const url = base+'/challenges/search?q='+pick(['intro','proyecto',''])+'&language='+pick(['ES','EN'])+'&page='+pick([0,1,2]);
  const r = http.get(url,{headers});
  check(r, {'search returns a page': res => res.status===200 && Array.isArray(res.json('content'))});
  sleep(0.3);
}
