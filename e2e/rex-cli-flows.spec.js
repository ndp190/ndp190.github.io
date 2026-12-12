import { test, expect } from './local-fixtures.js';

const terminal = page => page.locator('input[title="terminal-input"]');
const latest = page => page.getByTestId('latest-output');

async function command(page, text) {
  const input = terminal(page);
  await input.fill(text);
  await input.press('Enter');
  await expect(input).toHaveValue('');
}

test('help, echo, running command history, draft restore, unknown command, clear, and reload', async ({ page }) => {
  await page.goto('/');
  await command(page, 'help');
  await expect(latest(page)).toContainText('pwd');
  await expect(latest(page)).toContainText('cd');

  await command(page, 'echo rex smoke flow');
  await expect(latest(page)).toContainText('rex smoke flow');

  const input = terminal(page);
  await input.fill('saved draft');
  await input.press('ArrowUp');
  await expect(input).toHaveValue('echo rex smoke flow');
  await input.press('ArrowDown');
  await expect(input).toHaveValue('saved draft');
  await input.press('Control+u');
  await expect(input).toHaveValue('');

  await input.fill('copy this draft');
  await input.selectText();
  await input.press('Control+c');
  await expect(input).toHaveValue('copy this draft');
  await input.press('ArrowRight');
  await input.press('Control+c');
  await expect(input).toHaveValue('');

  await input.fill('c');
  await input.press('Tab');
  await expect(input).toHaveValue('cat');
  await input.press('Shift+Tab');
  await expect(input).toHaveValue('cd');
  await input.press('Escape');
  await expect(input).toHaveValue('cd');

  await command(page, 'history');
  await expect(latest(page)).toContainText('echo rex smoke flow');
  await command(page, 'no-such-command-here');
  await expect(page.getByTestId('not-found-0')).toContainText('no-such-command-here');
  await input.press('Control+l');
  await expect(page.getByTestId('input-command')).toHaveCount(0);

  await page.reload();
  await expect(page.getByTestId('about')).toBeVisible();
  await input.press('ArrowUp');
  // Existing behavior records the startup command, so the previous manual command may follow it.
  if (await input.inputValue() === 'about') await input.press('ArrowUp');
  await expect(input).toHaveValue('no-such-command-here');
  await command(page, 'clear');
  await expect(page.getByTestId('input-command')).toHaveCount(0);
});

test('navigate the virtual filesystem and read Markdown with relative and quoted paths', async ({ page }) => {
  await page.goto('/');
  const input = terminal(page);
  await input.fill('ls -l bl');
  await input.press('Tab');
  await expect(input).toHaveValue('ls -l blog/');
  await input.fill('cd bl');
  await input.press('Tab');
  await expect(input).toHaveValue('cd blog/');
  await input.press('Enter');
  await command(page, 'pwd');
  await expect(latest(page)).toContainText('blog');

  await command(page, 'ls -l');
  await expect(latest(page)).toContainText('hello-world.md');
  await command(page, 'tree');
  await expect(latest(page)).toContainText('hello-world.md');
  await command(page, 'cat "hello-world.md"');
  await expect(latest(page).getByRole('heading', { name: 'Hello World', exact: true })).toBeVisible();

  await command(page, 'cat .');
  await expect(latest(page)).toContainText('Is a directory');
  await command(page, 'cat "unfinished');
  await expect(page.getByTestId('terminal-wrapper')).toContainText('Syntax error: unfinished quote');

  await command(page, 'cd missing');
  await expect(latest(page)).toContainText('No such');
  await command(page, 'cd hello-world.md');
  await expect(latest(page)).toContainText('Not a directory');
  await command(page, 'cd ..');
  await command(page, 'ls');
  await expect(latest(page)).toContainText('blog');
});

test('theme and language selection persist across reloads', async ({ page }) => {
  await page.goto('/');
  await command(page, 'themes');
  await expect(latest(page)).toContainText('light');
  await command(page, 'themes set light');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('tsn-theme'))).toContain('light');
  await terminal(page).fill('language set v');
  await terminal(page).press('Tab');
  await expect(terminal(page)).toHaveValue('language set vn');
  await terminal(page).press('Enter');
  await expect(latest(page)).toContainText('vn (Tiếng Việt) *');
  await page.reload();
  await command(page, 'language');
  await expect(latest(page)).toContainText('vn (Tiếng Việt) *');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('tsn-theme'))).toContain('light');
  await command(page, 'language set en');
  await expect(latest(page)).toContainText('en (English) *');
});

test('public blog and bookmark deep links show content and metadata', async ({ page }) => {
  await page.goto('/blog/hello-world');
  await expect(page.getByRole('heading', { name: 'Hello World', exact: true })).toBeVisible();
  await expect(page).toHaveTitle(/Hello World.*Nikk Terminal/);
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', 'https://nikkdev.com/blog/hello-world');

  await page.goto('/bookmark/42');
  await expect(page.getByRole('heading', { name: 'Browser fixture article' })).toBeVisible();
  await expect(page).toHaveTitle(/Local fixture bookmark.*Nikk Terminal/);
});

test('print dashboard link describes the printer and opens the expected destination', async ({ page }) => {
  await page.goto('/');
  const about = page.getByTestId('about');
  const link = about.locator('a[href="https://print.nikkdev.com"], a[href="https://print.nikkdev.com/"]');
  await expect(link).toBeVisible();
  await expect(about).toContainText(/Bambu|printer|3D print/i);
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAttribute('rel', /\bnoopener\b/);

  const popupPromise = page.waitForEvent('popup');
  await link.click();
  const popup = await popupPromise;
  await expect(popup).toHaveURL('https://print.nikkdev.com/');
  await expect(popup.getByRole('heading', { name: 'Bambu dashboard fixture' })).toBeVisible();
});

test('Mermaid loads only for a post that contains its diagrams', async ({ page }) => {
  const rendererRequests = [];
  page.on('request', request => {
    if (/\/mermaid(?:\.core)?[.-].*\.js(?:\?|$)|\/mermaid\.js(?:\?|$)/i.test(request.url())) {
      rendererRequests.push(request.url());
    }
  });
  await page.goto('/');
  await expect(page.getByTestId('about')).toContainText('Local fixture bookmark');
  expect(rendererRequests).toHaveLength(0);
  await command(page, 'cat blog/building-my-own-read-later-app.md');
  await expect(latest(page).locator('svg[id^="mermaid-"]')).toHaveCount(2, { timeout: 15000 });
  expect(rendererRequests.length).toBeGreaterThan(0);
});

test('a failed bookmark request settles without a repeat fetch', async ({ page }) => {
  const url = 'https://r2.nikkdev.com/bookmark/local-test-bookmark.json';
  await page.route(url, route => route.fulfill({ status: 503, json: {} }));
  await page.goto('/');
  await expect(page.getByTestId('about')).toContainText('Local fixture bookmark');
  await command(page, 'cat bookmarks/local-test-bookmark.md');
  await expect(latest(page)).toContainText('Failed to load bookmark content');
  await expect(page.waitForRequest(url, { timeout: 500 })).rejects.toThrow(/Timeout/i);
  await expect(latest(page)).toContainText('Failed to load bookmark content');

  await command(page, 'echo terminal still works');
  await expect(latest(page)).toContainText('terminal still works');
});

test('mobile prompt can be focused and entered without horizontal page overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByTestId('about')).toBeVisible();
  await page.getByRole('button', { name: 'Go to terminal prompt' }).click();
  await expect(terminal(page)).toBeFocused();
  await command(page, 'echo mobile smoke flow');
  await expect(latest(page)).toContainText('mobile smoke flow');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('workspace shortcuts use the correct destinations and load local favicons', async ({ page }) => {
  await page.goto('/');
  const workspace = page.getByRole('navigation', { name: 'Workspace links' });
  const links = [
    ['3D print monitor', 'https://print.nikkdev.com/', 'print.svg'],
    ['Nguyen Talk', 'https://nguyentalk.com/', 'nguyen-talk.png'],
    ['Cokie', 'https://cokie.store/', 'cokie.png'],
    ['Running (sign-in required)', 'https://running.nikkdev.com/', 'running.png'],
  ];
  for (const [name, url, icon] of links) {
    const link = workspace.getByRole('link', { name, exact: true });
    await expect(link).toHaveAttribute('href', url);
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    const image = link.locator('img');
    await expect(image).toHaveAttribute('src', '/project-icons/' + icon);
    await expect.poll(() => image.evaluate(e => e.complete && e.naturalWidth > 0)).toBe(true);
    if (name.startsWith('Running')) await expect(link.getByTitle('Sign-in required')).toBeVisible();
    else await expect(link.getByTitle('Sign-in required')).toHaveCount(0);
  }
});

test('recent blog clicks run cat in a Rex-style dialog without changing the main terminal', async ({ page }) => {
  await page.goto('/');
  const trigger = page.getByRole('button', { name: 'hello-world.md', exact: true });
  const dialog = page.getByRole('dialog', { name: 'hello-world.md' });
  const transcript = page.getByTestId('input-command');
  await terminal(page).fill('echo keep this draft');
  await expect(transcript).toHaveCount(1);
  await trigger.click();
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('cat blog/hello-world.md');
  await expect(dialog.getByRole('heading', { name: /hello world/i })).toBeVisible();
  await expect(transcript).toHaveCount(1);

  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect(terminal(page)).toHaveValue('echo keep this draft');

  await trigger.press('Enter');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Close blog popup' }).click();
  await expect(dialog).toHaveCount(0);

  await command(page, 'cat blog/hello-world.md');
  await expect(dialog).toHaveCount(0);
  await expect(transcript.first()).toHaveText('cat blog/hello-world.md');
  await expect(latest(page).getByRole('heading', { name: /hello world/i })).toBeVisible();
});

test('the recent blog popup fits on mobile and closes without changing the route', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'hello-world.md', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'hello-world.md' });
  await expect(dialog).toBeVisible();
  const box = await dialog.boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(390);
  await dialog.getByRole('button', { name: 'Close blog popup' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page).toHaveURL(/\/$/);
});

test('the main Projects list links to the private running journal on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const link = page.getByTestId('about').getByRole('link', { name: 'How to train your Nikk', exact: true });
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute('href', 'https://running.nikkdev.com/');
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link.locator('..')).toContainText('Sign-in required.');
});

test('Hermes Agent is an unlinked work in progress in the Projects list', async ({ page }) => {
  await page.goto('/');
  const entry = page.getByTestId('about').getByText('Hermes Agent', { exact: true }).locator('..');
  await expect(entry).toBeVisible();
  await expect(entry).toContainText('🚧');
  await expect(entry).toContainText('Work in progress.');
  await expect(entry.getByRole('link')).toHaveCount(0);
});

test('Projects are displayed chronologically from oldest to newest', async ({ page }) => {
  await page.goto('/');
  const entries = page.getByTestId('about').locator('a, strong').filter({
    hasText: /^(Nguyen talk - podcast landing page|Cokie typo fashion ecommerce|How to train your Nikk|Hermes Agent|Print dashboard)$/,
  });
  await expect(entries).toHaveText([
    'Nguyen talk - podcast landing page', 'Cokie typo fashion ecommerce',
    'How to train your Nikk', 'Hermes Agent', 'Print dashboard',
  ]);
});

test('ls -l project shows chronological symlinks and leaves Hermes unlinked', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('about')).toContainText('ls -l project');
  await command(page, 'ls -l project');
  const result = latest(page);
  const links = result.getByRole('link');
  await expect(links).toHaveText(['nguyen-talk', 'cokie', 'running', 'print-dashboard']);
  for (const [name, url] of [
    ['nguyen-talk', 'https://nguyentalk.com/'], ['cokie', 'https://cokie.store/'],
    ['running', 'https://running.nikkdev.com/'], ['print-dashboard', 'https://print.nikkdev.com/'],
  ]) {
    await expect(result.getByRole('link', { name, exact: true })).toHaveAttribute('href', url);
    await expect(result).toContainText(name + ' -> ' + url);
  }
  await expect(result).toContainText('hermes-agent 🚧 Work in progress');
  await expect(result.getByRole('link', { name: /hermes/i })).toHaveCount(0);
  const opened = page.waitForEvent('popup');
  await result.getByRole('link', { name: 'print-dashboard' }).click();
  await expect(await opened).toHaveURL('https://print.nikkdev.com/');
  await command(page, 'cd project');
  await command(page, 'ls -l');
  await expect(latest(page).getByRole('link', { name: 'running' })).toBeVisible();
});
