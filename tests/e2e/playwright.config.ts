import { defineConfig, devices } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import './fixtures/make-wav.mjs';

const integrated = process.env.E2E_TARGET === 'integration';
const wav = fileURLToPath(new URL('./fixtures/tone.wav', import.meta.url));
const app = fileURLToPath(new URL('../../apps/web/', import.meta.url));
const chromiumPath = process.env.E2E_CHROMIUM_PATH;
const mockPort = Number(process.env.E2E_MOCK_PORT ?? 5173);
if (!Number.isInteger(mockPort) || mockPort < 1024 || mockPort > 65535) throw new Error('Invalid E2E_MOCK_PORT.');
const mockUrl = 'http://127.0.0.1:' + mockPort;
const baseURL = integrated ? process.env.E2E_BASE_URL : mockUrl;
if (integrated && !baseURL) throw new Error('E2E_BASE_URL is required for real stack testing.');

export default defineConfig({
  testDir: integrated ? './integration' : './specs',
  outputDir: integrated ? '../integration-results' : '../test-results',
  reporter: [['list'], ['html', { outputFolder: '../playwright-report', open: 'never' }]],
  ...(integrated ? {} : {
    ...(process.env.E2E_MOCK_EXTERNAL === '1' ? {} : { webServer: {
      command: 'node node_modules/vite/bin/vite.js --host 127.0.0.1 --mode test --port ' + mockPort,
      cwd: app,
      url: mockUrl,
      env: { VITE_DEPLOYMENT_ENV: 'test', VITE_AUTH_MODE: 'mock', VITE_API_BASE_URL: '' },
      reuseExistingServer: false,
    } }),
  }),
  use: {
    channel: chromiumPath ? undefined : 'chromium',
    baseURL,
    trace: integrated ? 'off' : 'retain-on-failure',
    permissions: ['microphone'],
    launchOptions: {
      executablePath: chromiumPath,
      args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream',
        '--use-file-for-fake-audio-capture=' + wav],
    },
  },
  projects: integrated ? [
    { name: 'chromium', use: devices['Desktop Chrome'] },
  ] : [
    { name: 'chromium', use: devices['Desktop Chrome'] },
    { name: 'mobile-chrome', use: devices['Pixel 7'] },
  ],
});
