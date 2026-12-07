import { getSettings } from './settings';

/**
 * Send a generated prompt to the local Pinpoint WebSocket + MCP bridge.
 */
export async function sendToBridge(prompt: string): Promise<void> {
  const settings = await getSettings();
  if (!settings.bridgeEnabled) {
    throw new Error('Local MCP bridge is disabled in Pinpoint Options.');
  }
  if (!settings.bridgeToken) {
    throw new Error('Bridge token is missing in Pinpoint Options.');
  }

  const url = `ws://127.0.0.1:${settings.bridgePort}`;

  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    const timeout = setTimeout(() => {
      ws.close();
      reject(new Error(`Timed out connecting to bridge at ${url}`));
    }, 3000);

    ws.onopen = () => {
      ws.send(JSON.stringify({ token: settings.bridgeToken, prompt }));
    };

    ws.onmessage = (ev) => {
      clearTimeout(timeout);
      try {
        const data = JSON.parse(String(ev.data)) as { ok?: boolean; error?: string };
        ws.close();
        if (data.ok) {
          resolve();
        } else {
          reject(new Error(data.error || 'Bridge rejected prompt'));
        }
      } catch {
        ws.close();
        resolve();
      }
    };

    ws.onerror = () => {
      clearTimeout(timeout);
      reject(new Error(`Could not connect to bridge at ${url}`));
    };
  });
}
