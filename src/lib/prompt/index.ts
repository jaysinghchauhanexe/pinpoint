import type { ElementContext, PinpointChange } from '../types';
import type { PromptStyle } from '../settings';

export interface GeneratePromptOptions {
  style: PromptStyle;
}

const COMPACT_STYLE_KEYS = new Set([
  'display',
  'width',
  'height',
  'color',
  'background-color',
  'font-size',
  'border-radius',
  'padding',
  'margin',
]);

function formatTargetLabel(ctx: ElementContext): string {
  const parts: string[] = [ctx.tag];
  if (ctx.text) {
    parts.push(`"${ctx.text}"`);
  } else if (ctx.attributes['aria-label']) {
    parts.push(`[aria-label="${ctx.attributes['aria-label']}"]`);
  }
  return parts.join(' ');
}

function formatSource(ctx: ElementContext): string | undefined {
  const src = ctx.source;
  if (!src) return undefined;

  const filePart = src.file
    ? src.line
      ? `${src.file}:${src.line}`
      : src.file
    : undefined;

  const chainPart =
    src.componentChain && src.componentChain.length > 0
      ? `component: ${src.componentChain.join(' > ')}`
      : src.componentName
        ? `component: ${src.componentName}`
        : undefined;

  if (filePart && chainPart) return `${filePart}  (${chainPart})`;
  return filePart || chainPart;
}

function formatStyles(
  styles: Record<string, string>,
  styleMode: PromptStyle
): string | undefined {
  const entries = Object.entries(styles).filter(([k]) =>
    styleMode === 'detailed' ? true : COMPACT_STYLE_KEYS.has(k)
  );
  if (entries.length === 0) return undefined;
  return entries.map(([k, v]) => `${k}: ${v}`).join('; ');
}

function formatElementBlock(
  ctx: ElementContext,
  styleMode: PromptStyle,
  indent = ''
): string[] {
  const lines: string[] = [];
  const src = formatSource(ctx);
  if (src) lines.push(`${indent}Source: ${src}`);
  lines.push(`${indent}Selector: ${ctx.selector}`);

  const styleStr = formatStyles(ctx.styles, styleMode);
  if (styleStr) {
    lines.push(`${indent}Current styles: ${styleStr}`);
  }

  if (styleMode === 'detailed' && ctx.outerHtml) {
    lines.push(`${indent}HTML: ${ctx.outerHtml}`);
  }

  return lines;
}

/**
 * Generate a compact, structured Markdown prompt from queued UI changes.
 */
export function generatePrompt(
  changes: PinpointChange[],
  options: GeneratePromptOptions = { style: 'compact' }
): string {
  if (changes.length === 0) return '';

  const firstCtx = changes[0]?.elements[0]?.context;
  const pagePath = firstCtx?.pagePath ?? '/';
  const pageTitle = firstCtx?.pageTitle;

  const headerLines = [
    'Implement these changes end-to-end (UI + logic):',
    pageTitle
      ? `Page: ${pagePath} (${pageTitle})`
      : `Page: ${pagePath}`,
  ];

  const changeBlocks = changes.map((change) => {
    const lines: string[] = [`## Change ${change.number}`, `Request: ${change.comment}`];

    if (change.elements.length === 1) {
      const ctx = change.elements[0]!.context;
      lines.push(`Target: ${formatTargetLabel(ctx)}`);
      lines.push(...formatElementBlock(ctx, options.style));
    } else {
      lines.push(`Targets (${change.elements.length} elements):`);
      change.elements.forEach((entry, idx) => {
        lines.push(`- Element ${idx + 1}: ${formatTargetLabel(entry.context)}`);
        lines.push(...formatElementBlock(entry.context, options.style, '  '));
      });
    }

    return lines.join('\n');
  });

  return [
    ...headerLines,
    '',
    changeBlocks.join('\n\n'),
  ].join('\n');
}
