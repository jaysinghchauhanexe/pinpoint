import type { ElementContext, ParentContext } from '../types';
import { generateSelector } from './selector';
import { extractSourceLocation } from './source-location';
import { extractRelevantStyles } from './styles';

const KEY_ATTRS = [
  'id',
  'role',
  'aria-label',
  'href',
  'type',
  'name',
  'placeholder',
  'alt',
] as const;

function isPasswordInput(el: Element): boolean {
  return (
    el.tagName.toLowerCase() === 'input' &&
    el.getAttribute('type')?.toLowerCase() === 'password'
  );
}

function getSafeText(el: Element): string {
  if (isPasswordInput(el)) return '';
  const tag = el.tagName.toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') {
    return '[redacted]';
  }
  const raw = (el as HTMLElement).innerText ?? el.textContent ?? '';
  const normalized = raw.replace(/\s+/g, ' ').trim();
  return normalized.length > 80 ? `${normalized.slice(0, 77)}...` : normalized;
}

function getSafeOuterHtml(el: Element): string {
  if (isPasswordInput(el)) return '<input type="password" />';
  const clone = el.cloneNode(true) as Element;

  // Redact any password/input values inside the cloned subtree
  const inputs = clone.querySelectorAll('input, textarea, select');
  inputs.forEach((inp) => {
    inp.removeAttribute('value');
  });

  let html = clone.outerHTML.replace(/\s+/g, ' ').trim();
  if (html.length <= 300) return html;

  // Collapse inner children if too long
  const openTagEnd = html.indexOf('>');
  const closeTagStart = html.lastIndexOf('</');
  if (openTagEnd !== -1 && closeTagStart > openTagEnd) {
    const openTag = html.slice(0, openTagEnd + 1);
    const closeTag = html.slice(closeTagStart);
    const collapsed = `${openTag}…${closeTag}`;
    if (collapsed.length <= 300) return collapsed;
  }

  return `${html.slice(0, 297)}...`;
}

function getParentContext(el: Element): ParentContext | undefined {
  const parent = el.parentElement;
  if (!parent) return undefined;
  const siblings = Array.from(parent.children);
  return {
    tag: parent.tagName.toLowerCase(),
    classes: Array.from(parent.classList).slice(0, 4),
    siblingCount: siblings.length,
    indexAmongSiblings: siblings.indexOf(el),
  };
}

/**
 * Extract full, privacy-safe context for a selected DOM element.
 */
export function extractElementContext(el: Element): ElementContext {
  const tag = el.tagName.toLowerCase();
  const attributes: Record<string, string> = {};
  for (const attr of KEY_ATTRS) {
    const val = el.getAttribute(attr);
    if (val !== null && val !== '') {
      attributes[attr] = val;
    }
  }

  const rect = el.getBoundingClientRect();

  return {
    selector: generateSelector(el),
    tag,
    classes: Array.from(el.classList).filter((c) => !c.startsWith('pinpoint-')),
    attributes,
    text: getSafeText(el),
    outerHtml: getSafeOuterHtml(el),
    styles: extractRelevantStyles(el),
    boundingBox: {
      x: Math.round(rect.x),
      y: Math.round(rect.y),
      width: Math.round(rect.width),
      height: Math.round(rect.height),
    },
    viewport: {
      width: typeof window !== 'undefined' ? window.innerWidth : 0,
      height: typeof window !== 'undefined' ? window.innerHeight : 0,
    },
    pagePath: typeof window !== 'undefined' ? window.location.pathname : '/',
    pageTitle: typeof document !== 'undefined' ? document.title : '',
    parent: getParentContext(el),
    source: extractSourceLocation(el),
  };
}
