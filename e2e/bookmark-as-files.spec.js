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

test('recent bookmarks open in a terminal popup and leave the shell draft untouched', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const trigger = page.getByRole('button', { name: 'Local fixture bookmark', exact: true });
  const dialog = page.getByRole('dialog', { name: 'Local fixture bookmark' });
  const input = page.locator('input[title="terminal-input"]');
  const transcript = page.getByTestId('input-command');
  await input.fill('echo keep this draft');

  await trigger.click();
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('cat bookmarks/local-test-bookmark.md');
  await expect(dialog.getByRole('heading', { name: 'Browser fixture article' })).toBeVisible();
  await expect(dialog.getByRole('link', { name: 'https://example.test/article' })).toHaveAttribute('href', 'https://example.test/article');
  await expect(transcript).toHaveCount(1);
  const box = await dialog.boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(390);

  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect(input).toHaveValue('echo keep this draft');

  await trigger.press('Enter');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Close bookmark popup' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect(input).toHaveValue('echo keep this draft');
  await expect(page).toHaveURL(/\/$/);
});
