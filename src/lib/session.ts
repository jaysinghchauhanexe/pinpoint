import type { PinpointChange } from './types';

function getSessionKey(): string {
  return `pinpoint_session:${window.location.origin}${window.location.pathname}`;
}

export async function saveSessionChanges(
  changes: PinpointChange[]
): Promise<void> {
  try {
    const storage = browser.storage?.session ?? browser.storage?.local;
    if (!storage) return;
    // Strip live DOM element references before serializing
    const serializable = changes.map((c) => ({
      ...c,
      elements: c.elements.map(({ element: _el, ...rest }) => rest),
    }));
    await storage.set({ [getSessionKey()]: serializable });
  } catch {
    // Ignore storage errors
  }
}

export async function clearSessionChanges(): Promise<void> {
  try {
    const storage = browser.storage?.session ?? browser.storage?.local;
    if (!storage) return;
    await storage.remove(getSessionKey());
  } catch {
    // Ignore
  }
}

export async function loadSessionChanges(): Promise<PinpointChange[]> {
  try {
    const storage = browser.storage?.session ?? browser.storage?.local;
    if (!storage) return [];
    const key = getSessionKey();
    const res = await storage.get(key);
    const saved = res[key] as PinpointChange[] | undefined;
    if (!Array.isArray(saved) || saved.length === 0) return [];

    return saved.map((c) => ({
      ...c,
      elements: c.elements.map((entry) => {
        const found = document.querySelector(entry.context.selector);
        if (found instanceof HTMLElement) {
          return { ...entry, element: found, missing: false };
        }
        return { ...entry, element: undefined, missing: true };
      }),
    }));
  } catch {
    return [];
  }
}
