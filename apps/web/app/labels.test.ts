import { label } from '@app/contracts';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

describe('R0-23 labels on a web page', () => {
  it.each([
    ['<b>Officer</b>', '&lt;b&gt;Officer&lt;/b&gt;'],
    ['<script>alert(1)</script>', '&lt;script&gt;alert(1)&lt;/script&gt;'],
  ])('R0-23.AC6 shows a label containing %s as text, never markup', (singular, escaped) => {
    const text = label({ labels: { worker: { singular } } }, 'worker', { form: 'sentence' });
    expect(renderToStaticMarkup(createElement('p', { title: text }, text))).toBe(
      `<p title="${escaped}">${escaped}</p>`,
    );
  });
});
