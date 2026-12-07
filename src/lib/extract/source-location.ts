import type { SourceLocation } from '../types';

interface ReactFiber {
  type?: unknown;
  return?: ReactFiber | null;
  _debugSource?: {
    fileName?: string;
    lineNumber?: number;
  };
  _debugOwner?: ReactFiber | null;
}

function getReactComponentName(type: unknown): string | undefined {
  if (!type) return undefined;
  if (typeof type === 'function') {
    const fn = type as { displayName?: string; name?: string };
    return fn.displayName || fn.name || undefined;
  }
  if (typeof type === 'object') {
    const obj = type as {
      displayName?: string;
      render?: { displayName?: string; name?: string };
      type?: unknown;
    };
    if (obj.displayName) return obj.displayName;
    if (obj.render) return obj.render.displayName || obj.render.name;
    if (obj.type) return getReactComponentName(obj.type);
  }
  return undefined;
}

function extractReactSource(el: Element): SourceLocation | undefined {
  const fiberKey = Object.keys(el).find(
    (k) => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$')
  );
  if (!fiberKey) return undefined;

  let fiber = (el as unknown as Record<string, unknown>)[fiberKey] as
    | ReactFiber
    | undefined;
  if (!fiber) return undefined;

  const chain: string[] = [];
  let file: string | undefined;
  let line: number | undefined;

  let curr: ReactFiber | null | undefined = fiber;
  let steps = 0;
  while (curr && steps < 40) {
    if (!file && curr._debugSource?.fileName) {
      file = curr._debugSource.fileName;
      line = curr._debugSource.lineNumber;
    }

    const name = getReactComponentName(curr.type);
    if (name && !chain.includes(name)) {
      chain.push(name);
      if (chain.length >= 3 && file) break;
    }

    curr = curr.return ?? curr._debugOwner;
    steps++;
  }

  if (chain.length === 0 && !file) return undefined;

  return {
    file,
    line,
    componentName: chain[0],
    componentChain: chain.slice(0, 3).reverse(),
  };
}

function extractVueSource(el: Element): SourceLocation | undefined {
  const vueComp = (el as unknown as Record<string, unknown>)
    .__vueParentComponent as
    | { type?: { name?: string; __name?: string; __file?: string } }
    | undefined;
  if (!vueComp?.type) return undefined;

  const name = vueComp.type.name || vueComp.type.__name;
  const file = vueComp.type.__file;
  if (!name && !file) return undefined;

  return {
    file,
    componentName: name,
    componentChain: name ? [name] : undefined,
  };
}

function extractSvelteSource(el: Element): SourceLocation | undefined {
  const meta = (el as unknown as Record<string, unknown>).__svelte_meta as
    | { loc?: { file?: string; line?: number } }
    | undefined;
  if (!meta?.loc?.file) return undefined;

  return {
    file: meta.loc.file,
    line: meta.loc.line,
  };
}

/**
 * Extract source file, line, and component chain from data attributes
 * or React/Vue/Svelte dev metadata.
 */
export function extractSourceLocation(el: Element): SourceLocation | undefined {
  const attrSrc =
    el.getAttribute('data-pinpoint-src') || el.getAttribute('data-source');
  if (attrSrc) {
    const match = attrSrc.match(/^(.*):(\d+)$/);
    const react = extractReactSource(el);
    return {
      file: match ? match[1] : attrSrc,
      line: match ? Number(match[2]) : undefined,
      componentName: react?.componentName,
      componentChain: react?.componentChain,
    };
  }

  return (
    extractReactSource(el) ?? extractVueSource(el) ?? extractSvelteSource(el)
  );
}
