// BASE_URL set: test that address, start no server. Otherwise serve this folder locally.
const { defineConfig } = require('@playwright/test');

const baseURL = process.env.BASE_URL || 'http://127.0.0.1:4173/';

module.exports = defineConfig({
  testDir: 'tests/browser',
  testMatch: '*.spec.js',
  use: { baseURL },
  ...(process.env.BASE_URL
    ? {}
    : {
        webServer: {
          command: 'node tests/browser/server.js',
          url: baseURL,
          reuseExistingServer: false
        }
      })
});
