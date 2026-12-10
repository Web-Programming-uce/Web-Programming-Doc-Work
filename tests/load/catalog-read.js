import http from 'k6/http';
import { sleep } from 'k6';
import { base, headers, thresholds, validCatalog } from './lib/config.js';
export const options = {stages:[{duration:'10s',target:5},{duration:'15s',target:5},{duration:'5s',target:0}], thresholds: thresholds(500)};
export default function () {
  validCatalog(http.get(base+'/challenges',{headers}));
  sleep(0.25);
}
