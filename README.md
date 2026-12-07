# Pinpoint

**Pinpoint** is a Manifest V3 browser extension for developers building web apps on `localhost`. `Alt + Click` any element on your page, describe the change you want, and either **Copy** a compact, token-optimized Markdown prompt or **Send** it directly to your AI coding agent via the optional local MCP bridge.

## Showcase

### Pinpoint any element, attach your request, and send
`Alt + Click` any component on your page to capture its exact selector, source file, and styles—then send it straight to your AI agent or queue it up.

![Select element and add comment](docs/screenshots/select-comment.png)

### Batch multiple changes, save tokens, develop faster
Group multiple comments across your UI and **Copy** one compact, structured prompt—or **Send** them all at once—so your agent never guesses which element you mean.

![Numbered pins and floating toolbar](docs/screenshots/pins-toolbar.png)

## Install & Build

```bash
pnpm install
pnpm build
```

To load the unpacked extension in Chrome / Edge / Brave:
1. Open `chrome://extensions` and enable **Developer mode**.
2. Click **Load unpacked** and select `.output/chrome-mv3`.

For development with hot reload (runs on port `3099` so it never conflicts with your app on `3000`):
```bash
pnpm dev
```

## Usage

1. Open your app on `http://localhost:3000` (default allowed port; add more ports in **Extension Options**).
2. Hold **`Alt`** and hover over elements to preview their `tag.class` and dimensions.
3. **`Alt + Click`** an element to select it and open the comment card.
   - `Alt + Click` additional elements while the card is open to group them under one shared comment.
   - Press **`Enter`** (or click **✓**) to save as a numbered pin, or **✕** / **`Esc`** to discard.
4. Use the draggable bottom-center toolbar to **Copy** all queued changes to your clipboard, **Send** them to the MCP bridge, or **−** to minimize it to a circular icon.

## Optional: Local MCP Bridge

Pinpoint includes a lightweight local WebSocket + MCP stdio server in [bridge/server.ts](bridge/server.ts) (bound to `127.0.0.1` only).

1. Add `pinpoint` to your AI client's MCP config (e.g. `opencode.json`):
   ```json
   {
     "$schema": "https://opencode.ai/config.json",
     "mcp": {
       "pinpoint": {
         "type": "local",
         "command": ["node", "/path/to/pinpoint/bridge/server.ts"],
         "environment": {
           "PINPOINT_BRIDGE_PORT": "3098",
           "PINPOINT_BRIDGE_TOKEN": "your-secret-token"
         },
         "enabled": true
       }
     }
   }
   ```
2. Open **Extension Options** → **Local MCP Bridge**, check **Enabled**, enter port `3098` and the same token, and click **Save bridge settings**.

## Source Mapping

Pinpoint locates the source file and component for each selected element in this order:
1. **`data-pinpoint-src` / `data-source` attribute** (e.g. `data-pinpoint-src="src/components/PricingCard.tsx:42"`).
2. **React**: Reads `__reactFiber$...` for component name, owner chain, and `_debugSource` (React 18 and earlier dev builds; React 19 still provides component name and owner chain).
3. **Vue**: Reads `__vueParentComponent` (`name` and `type.__file`).
4. **Svelte**: Reads `__svelte_meta` (`loc.file` and `loc.line`).

## Testing

```bash
pnpm test
pnpm typecheck
pnpm build
```
