import { describe, it, expect, beforeEach } from 'vitest';
import {
  generateSelector,
  extractSourceLocation,
  extractElementContext,
} from '../src/lib/extract';

describe('generateSelector', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('prefers data-testid over id and classes', () => {
    document.body.innerHTML = `
      <button id="btn-1" data-testid="pricing-cta" class="btn primary">Get started</button>
    `;
    const btn = document.querySelector('button')!;
    expect(generateSelector(btn)).toBe('[data-testid="pricing-cta"]');
  });

  it('uses unique id when no testid is present', () => {
    document.body.innerHTML = `<div id="hero-title">Hello</div>`;
    const el = document.querySelector('#hero-title')!;
    expect(generateSelector(el)).toBe('#hero-title');
  });

  it('uses aria-label when unique', () => {
    document.body.innerHTML = `<button aria-label="Close modal">X</button>`;
    const btn = document.querySelector('button')!;
    expect(generateSelector(btn)).toBe('button[aria-label="Close modal"]');
  });

  it('falls back to a unique CSS path when needed', () => {
    document.body.innerHTML = `
      <section>
        <ul>
          <li>First</li>
          <li>Second</li>
        </ul>
      </section>
    `;
    const second = document.querySelectorAll('li')[1]!;
    const sel = generateSelector(second);
    expect(document.querySelectorAll(sel).length).toBe(1);
    expect(document.querySelector(sel)).toBe(second);
  });
});

describe('extractSourceLocation', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('reads data-pinpoint-src attribute', () => {
    document.body.innerHTML = `<button data-pinpoint-src="src/components/PricingCard.tsx:42">Buy</button>`;
    const btn = document.querySelector('button')!;
    expect(extractSourceLocation(btn)).toEqual({
      file: 'src/components/PricingCard.tsx',
      line: 42,
      componentName: undefined,
      componentChain: undefined,
    });
  });

  it('extracts React fiber component name, _debugSource, and chain', () => {
    document.body.innerHTML = `<button>Click</button>`;
    const btn = document.querySelector('button')!;
    function Button() {}
    function PricingCard() {}
    (btn as unknown as Record<string, unknown>).__reactFiber$abc = {
      type: Button,
      _debugSource: { fileName: 'src/Button.tsx', lineNumber: 12 },
      return: {
        type: PricingCard,
        return: null,
      },
    };
    const loc = extractSourceLocation(btn);
    expect(loc?.file).toBe('src/Button.tsx');
    expect(loc?.line).toBe(12);
    expect(loc?.componentName).toBe('Button');
    expect(loc?.componentChain).toEqual(['PricingCard', 'Button']);
  });
});

describe('extractElementContext', () => {
  it('redacts password and input values', () => {
    document.body.innerHTML = `<input type="password" value="secret123" />`;
    const input = document.querySelector('input')!;
    const ctx = extractElementContext(input);
    expect(ctx.text).toBe('');
    expect(ctx.outerHtml).toBe('<input type="password" />');
  });
});
