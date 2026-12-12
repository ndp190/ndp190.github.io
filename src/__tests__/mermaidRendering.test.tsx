import React from 'react';
import { render, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { ThemeProvider } from 'styled-components';
import Mermaid from '../components/Mermaid';
import themes from '../components/styles/themes';

const engine = vi.hoisted(() => ({
  initialize: vi.fn(),
  render: vi.fn(async () => ({ svg: '<svg data-rendered="true"></svg>' })),
}));

vi.mock('mermaid', () => ({ default: engine }));

it('initializes the diagram engine only on use and reuses it across diagrams', async () => {
  expect(engine.initialize).not.toHaveBeenCalled();
  const { container } = render(
    <ThemeProvider theme={themes.dark}>
      <Mermaid chart="graph LR; A-->B" />
      <Mermaid chart="graph LR; C-->D" />
    </ThemeProvider>
  );
  await waitFor(() => expect(container.querySelectorAll('svg[data-rendered]')).toHaveLength(2));
  expect(engine.initialize).toHaveBeenCalledTimes(1);
  expect(engine.initialize).toHaveBeenCalledWith(expect.objectContaining({ securityLevel: 'strict' }));
  expect(engine.render).toHaveBeenCalledTimes(2);
});
