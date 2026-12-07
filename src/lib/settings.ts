export type PromptStyle = 'compact' | 'detailed';

export interface PinpointSettings {
  allowedPorts: number[];
  promptStyle: PromptStyle;
  ignoreSelectors: string[];
  bridgeEnabled: boolean;
  bridgePort: number;
  bridgeToken: string;
}

export const DEFAULT_SETTINGS: PinpointSettings = {
  allowedPorts: [3000],
  promptStyle: 'compact',
  ignoreSelectors: [],
  bridgeEnabled: false,
  bridgePort: 3098,
  bridgeToken: '',
};

const STORAGE_KEY = 'pinpoint_settings';

/**
 * Load user settings from chrome.storage.sync (or local fallback),
 * merging with defaults.
 */
export async function getSettings(): Promise<PinpointSettings> {
  try {
    const storage = browser.storage?.sync ?? browser.storage?.local;
    if (!storage) return { ...DEFAULT_SETTINGS };
    const result = await storage.get(STORAGE_KEY);
    const saved = result[STORAGE_KEY] as Partial<PinpointSettings> | undefined;
    if (!saved) return { ...DEFAULT_SETTINGS };

    return {
      allowedPorts:
        Array.isArray(saved.allowedPorts) && saved.allowedPorts.length > 0
          ? saved.allowedPorts
          : DEFAULT_SETTINGS.allowedPorts,
      promptStyle:
        saved.promptStyle === 'detailed' ? 'detailed' : 'compact',
      ignoreSelectors: Array.isArray(saved.ignoreSelectors)
        ? saved.ignoreSelectors
        : DEFAULT_SETTINGS.ignoreSelectors,
      bridgeEnabled: Boolean(saved.bridgeEnabled),
      bridgePort:
        typeof saved.bridgePort === 'number' && saved.bridgePort > 0
          ? saved.bridgePort
          : DEFAULT_SETTINGS.bridgePort,
      bridgeToken:
        typeof saved.bridgeToken === 'string'
          ? saved.bridgeToken
          : DEFAULT_SETTINGS.bridgeToken,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

/**
 * Save user settings to chrome.storage.sync (or local fallback).
 */
export async function saveSettings(
  partial: Partial<PinpointSettings>
): Promise<PinpointSettings> {
  const current = await getSettings();
  const next: PinpointSettings = {
    ...current,
    ...partial,
  };
  const storage = browser.storage?.sync ?? browser.storage?.local;
  if (storage) {
    await storage.set({ [STORAGE_KEY]: next });
  }
  return next;
}

/**
 * Check whether a URL is on localhost / 127.0.0.1 / [::1] and matches
 * one of the user's configured allowedPorts.
 */
export function isUrlAllowed(
  rawUrl: string | undefined,
  allowedPorts: number[]
): boolean {
  if (!rawUrl) return false;
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return false;

    const host = url.hostname.toLowerCase();
    const isLocalOrLan =
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '[::1]' ||
      host.startsWith('192.168.') ||
      host.startsWith('10.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host);
    if (!isLocalOrLan) return false;

    const port = url.port
      ? Number(url.port)
      : url.protocol === 'https:'
        ? 443
        : 80;

    return allowedPorts.includes(port);
  } catch {
    return false;
  }
}
