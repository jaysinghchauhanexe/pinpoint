import { getSettings, isUrlAllowed } from '../lib/settings';

async function showBlockedBadge(tabId: number): Promise<void> {
  try {
    await browser.action.setBadgeText({ tabId, text: '!' });
    await browser.action.setBadgeBackgroundColor({ tabId, color: '#ef4444' });
    setTimeout(() => {
      browser.action.setBadgeText({ tabId, text: '' }).catch(() => {});
    }, 2000);
  } catch {
    // Ignore badge errors on restricted tabs
  }
}

async function togglePinpointOnTab(tab: { id?: number; url?: string }): Promise<void> {
  if (!tab.id) return;

  const settings = await getSettings();
  if (!isUrlAllowed(tab.url, settings.allowedPorts)) {
    await showBlockedBadge(tab.id);
    return;
  }

  try {
    await browser.tabs.sendMessage(tab.id, { type: 'PINPOINT_TOGGLE' });
  } catch {
    // Content script not yet injected into this tab; inject on demand.
    try {
      await browser.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['content-scripts/content.js'],
      });
      await browser.tabs.sendMessage(tab.id, { type: 'PINPOINT_TOGGLE' });
    } catch (err) {
      console.error('[Pinpoint] Failed to inject content script:', err);
    }
  }
}

export default defineBackground(() => {
  browser.action.onClicked.addListener(async (tab) => {
    await togglePinpointOnTab(tab);
  });

  browser.commands.onCommand.addListener(async (command) => {
    if (command !== 'toggle-selection-mode') return;
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    if (tab) {
      await togglePinpointOnTab(tab);
    }
  });
});
