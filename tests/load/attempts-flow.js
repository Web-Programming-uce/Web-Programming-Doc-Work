import http from 'k6/http';
import { check,fail,sleep } from 'k6';
import { Trend } from 'k6/metrics';
import { base } from './lib/config.js';
import { getDevToken } from './lib/dev-login.js';
const elapsed = new Trend('attempt_total_ms',true);
const limit = Number(__ENV.ATTEMPT_P95_MS || 30000);
export const options = {vus:1,iterations:3,thresholds:{
  attempt_total_ms:['p(95)<'+limit],checks:['rate==1'],http_req_failed:['rate<0.01']
}};
export function setup() {
  if (!(limit>0)) throw new Error('ATTEMPT_P95_MS must be positive');
  if (!__ENV.TOKEN && !(__ENV.LOAD_USER && __ENV.LOAD_PASSWORD)) {
    throw new Error('Provide a synthetic USER token or DEV learner credentials');
  }
}
// 800 Hz stereo unsigned PCM, 8 bit, 75 seconds (120 KB).
function makeWav() {
  const channels = 2, rate = 800, bytes = rate*channels*75;
  const buffer = new ArrayBuffer(44+bytes);
  const view = new DataView(buffer);
  function tag(offset,text) { for (let i=0;i<text.length;i++) view.setUint8(offset+i,text.charCodeAt(i)); }
  tag(0,'RIFF'); view.setUint32(4,36+bytes,true); tag(8,'WAVE'); tag(12,'fmt ');
  view.setUint32(16,16,true); view.setUint16(20,1,true); view.setUint16(22,channels,true);
  view.setUint32(24,rate,true); view.setUint32(28,rate*channels,true);
  view.setUint16(32,channels,true); view.setUint16(34,8,true); tag(36,'data'); view.setUint32(40,bytes,true);
  for (let i=0;i<bytes;i++) view.setUint8(44+i,128+Math.round(24*Math.sin(Math.floor(i/channels)*Math.PI/4)));
  return buffer;
}
const wav = makeWav();
let token;
export default function () {
  try {
    token ??= getDevToken();
  } catch (error) {
    check(false, {'DEV learner authentication succeeded': ok => ok});
    throw error;
  }
  const headers = {Authorization: 'Bearer ' + token};
  const start = Date.now();
  const created = http.post(base+'/attempts', JSON.stringify({challengeId:'intro'}),{
    headers:{...headers,'Content-Type':'application/json','Idempotency-Key':crypto.randomUUID()}
  });
  if (!check(created,{'attempt created': r => r.status===201 && !!r.json('id')})) fail('Create failed');
  const url = base+'/attempts/'+created.json('id');
  const upload = http.put(url+'/audio',{file:http.file(wav,'synthetic.wav','audio/wav'),durationMs:'75000'},{headers});
  if (!check(upload,{'upload accepted': r=>r.status===202})) fail('Upload failed');
  let status;
  while (Date.now()-start < 60000) {
    const result = http.get(url,{headers});
    if (result.status!==200) break;
    status = result.json('status');
    if (['SCORED','REVIEW_REQUIRED','FAILED'].includes(status)) break;
    sleep(0.5);
  }
  elapsed.add(Date.now()-start);
  check(status,{'attempt evaluated': value=>['SCORED','REVIEW_REQUIRED'].includes(value)});
}
