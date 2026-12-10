import http from 'k6/http';
import hashing from 'k6/crypto';
import encoding from 'k6/encoding';

// Use the same public PKCE client as the browser against the disposable DEV realm.
export function getDevToken() {
  if (__ENV.TOKEN) return __ENV.TOKEN;
  const port = __ENV.KEYCLOAK_PORT || '8180';
  if (!/^\d{1,5}$/.test(port) || !__ENV.LOAD_USER || !__ENV.LOAD_PASSWORD) {
    throw new Error('Provide TOKEN or the local realm port and synthetic LOAD_USER / LOAD_PASSWORD');
  }
  const issuer = 'http://127.0.0.1:' + port + '/realms/skillcheck';
  const oidc = issuer + '/protocol/openid-connect';
  const callback = 'http://127.0.0.1:8080/load-test-callback';
  const verifier = (crypto.randomUUID() + crypto.randomUUID()).replace(/-/g, '');
  const challenge = encoding.b64encode(hashing.sha256(verifier, 'binary'), 'rawurl');
  const state = crypto.randomUUID();
  const form = http.get(oidc + '/auth?client_id=skillcheck-web&response_type=code&scope=openid' +
    '&redirect_uri=' + encodeURIComponent(callback) + '&state=' + state +
    '&code_challenge_method=S256&code_challenge=' + challenge);
  const action = form.html().find('form#kc-form-login').attr('action');
  if (form.status !== 200 || !action || !action.startsWith(issuer + '/login-actions/')) {
    throw new Error('Local Keycloak login form unavailable');
  }
  // Browsers accept Secure auth cookies on loopback HTTP. k6's cookie jar
  // needs the cookies from this login form for the same-origin DEV POST.
  const cookies = {};
  for (const [name, values] of Object.entries(form.cookies)) {
    cookies[name] = {value: values[0].value, replace: true};
  }
  const login = http.post(action, {username: __ENV.LOAD_USER, password: __ENV.LOAD_PASSWORD},
    {cookies, redirects: 0, tags: {name: 'Keycloak learner login'}});
  const location = login.headers.Location || '';
  if (login.status !== 302 || !location.startsWith(callback + '?')) throw new Error('DEV learner login failed');
  const params = Object.fromEntries(location.slice(callback.length + 1).split('&')
    .map(pair => pair.split('=').map(decodeURIComponent)));
  if (params.state !== state || !params.code) throw new Error('Invalid authorization callback');
  const token = http.post(oidc + '/token', {grant_type: 'authorization_code', client_id: 'skillcheck-web',
    redirect_uri: callback, code_verifier: verifier, code: params.code});
  if (token.status !== 200 || !token.json('access_token')) throw new Error('DEV token exchange failed');
  return token.json('access_token');
}
