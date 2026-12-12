import { test as base, expect } from '@playwright/test';

export const bookmarkFixture = {
  id: 42,
  key: 'local-test-bookmark',
  title: 'Local fixture bookmark',
  description: 'A deterministic bookmark for browser tests.',
  url: 'https://example.test/article',
};

export const test = base.extend({
  page: async ({ page, context, baseURL }, use) => {
    const siteOrigin = new URL(baseURL).origin;
    await context.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.origin === siteOrigin) return route.fallback();
      if (url.origin === 'https://r2.nikkdev.com') {
        if (url.pathname === '/bookmark/manifest.json') {
          return route.fulfill({ json: { bookmarks: [bookmarkFixture], updatedAt: '2026-12-12T12:00:00Z' } });
        }
        if (url.pathname === '/bookmark/local-test-bookmark.json') {
          return route.fulfill({ json: {
            url: bookmarkFixture.url,
            scrapedAt: '2026-12-12T12:00:00Z',
            firecrawlResponse: { success: true, data: {
              markdown: '# Browser fixture article\n\nRendered bookmark body.',
            } },
          } });
        }
        return route.fulfill({ status: 404, json: {} });
      }
      if (url.origin === 'https://api.open-meteo.com' && url.pathname === '/v1/forecast') {
        return route.fulfill({ json: { current: { temperature_2m: 24, weather_code: 2, is_day: 1 } } });
      }
      if (url.origin === 'https://print.nikkdev.com') {
        return route.fulfill({ contentType: 'text/html', body: '<h1>Bambu dashboard fixture</h1>' });
      }
      return route.abort();
    });
    await use(page);
  },
});
export { expect };
