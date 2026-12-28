const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: '.',
  timeout: 20_000,
  workers: 1,
  outputDir: 'results/files',
  reporter: [['list'], ['junit', { outputFile: 'results/junit.xml' }], ['html', { outputFolder: 'results/html', open: 'never' }]],
  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:8080',
    screenshot: 'only-on-failure',
    viewport: { width: 1200, height: 760 },
  },
});
