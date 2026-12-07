const STYLE_ALLOWLIST = [
  'display',
  'position',
  'width',
  'height',
  'margin',
  'padding',
  'font-size',
  'font-weight',
  'line-height',
  'color',
  'background-color',
  'border',
  'border-radius',
  'gap',
  'flex-direction',
  'justify-content',
  'align-items',
  'grid-template-columns',
  'z-index',
] as const;

const DEFAULT_VALUES: Record<string, Set<string>> = {
  position: new Set(['static']),
  margin: new Set(['0px']),
  padding: new Set(['0px']),
  'background-color': new Set(['rgba(0, 0, 0, 0)', 'transparent']),
  'border-radius': new Set(['0px']),
  gap: new Set(['normal', '0px']),
  'flex-direction': new Set(['row']),
  'justify-content': new Set(['normal']),
  'align-items': new Set(['normal']),
  'grid-template-columns': new Set(['none']),
  'z-index': new Set(['auto']),
};

/**
 * Extract a compact map of relevant computed styles, omitting browser defaults.
 */
export function extractRelevantStyles(el: Element): Record<string, string> {
  if (typeof window === 'undefined' || !window.getComputedStyle) return {};
  const computed = window.getComputedStyle(el);
  const result: Record<string, string> = {};

  for (const prop of STYLE_ALLOWLIST) {
    const val = computed.getPropertyValue(prop)?.trim();
    if (!val) continue;
    if (DEFAULT_VALUES[prop]?.has(val)) continue;
    if (prop === 'border' && val.startsWith('0px none')) continue;
    result[prop] = val;
  }

  return result;
}
