import React from 'react';
import { expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import { ThemeProvider } from 'styled-components';
import MarkdownRenderer from '../components/MarkdownRenderer';
import themes from '../components/styles/themes';

vi.unmock('react-markdown');
vi.unmock('remark-gfm');
vi.unmock('rehype-raw');

it('constrains raw HTML while preserving the terminal’s markdown styling and media', () => {
  const content = [
    '<iframe title="Unsupported embedded content"></iframe>',
    '<div class="reading-progress-marker">Reading progress</div>',
    '<mark class="annotation-highlight">Saved annotation</mark>',
    '<video controls><source src="/example.webm" type="video/webm"></video>',
    'An inline expression: $x^2$.',
  ].join('\n\n');
  const { container } = render(
    <ThemeProvider theme={themes.dark}>
      <MarkdownRenderer content={content} allowHtml />
    </ThemeProvider>
  );
  expect(container.querySelector('iframe')).toBeNull();
  expect(container.querySelector('.reading-progress-marker')?.textContent).toBe('Reading progress');
  expect(container.querySelector('mark.annotation-highlight')?.textContent).toBe('Saved annotation');
  expect(container.querySelector('video > source')?.getAttribute('src')).toBe('/example.webm');
  expect(container.querySelector('.katex')).not.toBeNull();
});
