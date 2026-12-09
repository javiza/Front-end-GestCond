import { defineConfig } from '@playwright/test';

/**
 * Pruebas de responsividad. Levantan la app con `npm start` (o usan E2E_BASE_URL si ya está corriendo)
 * y revisan las pantallas en tres anchos de teléfono/tablet.
 *   npx playwright install chromium     (solo la primera vez)
 *   npm run test:responsive
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: process.env['E2E_BASE_URL'] ?? 'http://localhost:4200',
    locale: 'es-CL',
  },
  webServer: process.env['E2E_BASE_URL']
    ? undefined
    : { command: 'npm start', url: 'http://localhost:4200', reuseExistingServer: true, timeout: 240_000 },
});
