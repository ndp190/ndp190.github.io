import { test, expect } from './local-fixtures.js';

test('ls bookmarks shows mocked files; cat renders the requested bookmark', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('about')).toContainText('Local fixture bookmark');
  const input = page.locator('input[title="terminal-input"]');
  await input.fill('ls bookmarks');
  await input.press('Enter');
  await expect(page.getByTestId('latest-output')).toContainText('local-test-bookmark.md');

  await input.fill('cat bookmarks/local-test-bookmark.md');
  await input.press('Enter');
  const output = page.getByTestId('latest-output');
  await expect(output.getByRole('heading', { name: 'Browser fixture article' })).toBeVisible();
  await expect(output).toContainText('Rendered bookmark body.');
  await expect(output.getByRole('link', { name: 'https://example.test/article' })).toHaveAttribute('href', 'https://example.test/article');
});
