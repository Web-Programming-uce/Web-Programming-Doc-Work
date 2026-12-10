import http from 'k6/http';
import { Rate } from 'k6/metrics';
import { check } from 'k6';
import { base,headers } from './lib/config.js';
const a = new Rate('core_a_share');
const b = new Rate('core_b_share');
export const options = {vus:4,iterations:200,thresholds:{core_a_share:['rate>=0.30'],core_b_share:['rate>=0.30'],checks:['rate==1']}};
export default function () {
  const r = http.get(base+'/instance',{headers});
  const id = r.status===200 ? r.json('instanceId') : '';
  a.add(id==='core-a');
  b.add(id==='core-b');
  check(id,{'known replica': value => value==='core-a' || value==='core-b'});
}
