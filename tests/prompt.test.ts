import { describe, it, expect } from 'vitest';
import { generatePrompt } from '../src/lib/prompt';
import type { PinpointChange } from '../src/lib/types';

const baseContext = {
  selector: '[data-testid="pricing-cta"]',
  tag: 'button',
  classes: ['btn', 'btn-secondary'],
  attributes: {},
  text: 'Get started',
  outerHtml: '<button class="btn btn-secondary">Get started</button>',
  styles: {
    height: '36px',
    'background-color': '#e5e7eb',
    'border-radius': '4px',
    'z-index': '10',
  },
  boundingBox: { x: 10, y: 20, width: 120, height: 36 },
  viewport: { width: 1280, height: 720 },
  pagePath: '/pricing',
  pageTitle: 'Pricing',
  source: {
    file: 'src/components/PricingCard.tsx',
    line: 42,
    componentName: 'Button',
    componentChain: ['PricingCard', 'Button'],
  },
};

describe('generatePrompt', () => {
  it('formats a single change in compact mode without HTML', () => {
    const changes: PinpointChange[] = [
      {
        id: '1',
        number: 1,
        comment: 'Make this button taller and use the primary color',
        createdAt: 1,
        elements: [{ id: 'e1', context: baseContext }],
      },
    ];

    const out = generatePrompt(changes, { style: 'compact' });
    expect(out).toContain('Page: /pricing (Pricing)');
    expect(out).toContain('## Change 1');
    expect(out).toContain('Target: button "Get started"');
    expect(out).toContain(
      'Source: src/components/PricingCard.tsx:42  (component: PricingCard > Button)'
    );
    expect(out).toContain('Selector: [data-testid="pricing-cta"]');
    expect(out).not.toContain('HTML:');
    expect(out).toContain('Implement these changes end-to-end (UI + logic):');
  });

  it('includes HTML and all styles in detailed mode', () => {
    const changes: PinpointChange[] = [
      {
        id: '1',
        number: 1,
        comment: 'Adjust spacing',
        createdAt: 1,
        elements: [{ id: 'e1', context: baseContext }],
      },
    ];

    const out = generatePrompt(changes, { style: 'detailed' });
    expect(out).toContain('HTML: <button class="btn btn-secondary">Get started</button>');
    expect(out).toContain('z-index: 10');
  });

  it('groups multi-selected elements under one change', () => {
    const changes: PinpointChange[] = [
      {
        id: '1',
        number: 1,
        comment: 'Make these match',
        createdAt: 1,
        elements: [
          { id: 'e1', context: baseContext },
          {
            id: 'e2',
            context: {
              ...baseContext,
              selector: '#alt-cta',
              text: 'Learn more',
              source: undefined,
            },
          },
        ],
      },
    ];

    const out = generatePrompt(changes, { style: 'compact' });
    expect(out).toContain('Targets (2 elements):');
    expect(out).toContain('- Element 1: button "Get started"');
    expect(out).toContain('- Element 2: button "Learn more"');
    expect(out).toContain('Selector: #alt-cta');
  });
});
