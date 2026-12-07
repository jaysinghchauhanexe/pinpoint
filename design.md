# Pinpoint — Architecture & Design

## Overview
Pinpoint is a Manifest V3 browser extension built with **WXT**, **React 19**, **TypeScript (strict)**, **Tailwind CSS**, and **Zustand**. It lets developers on `localhost` / `127.0.0.1` (scoped to user-configured ports, default `3000`) click UI elements, attach change requests, and export a compact, structured Markdown prompt for AI coding agents.

## Key Design Decisions

1. **On-Demand Injection + Port Scoping**
   - Uses minimal permissions: `activeTab`, `scripting`, `storage`.
   - Default allowed port is `[3000]`, configurable in the Options page (`allowedPorts` in `chrome.storage.sync`).
   - Clicking the toolbar icon or pressing `Alt+Shift+P` checks if the active tab is `localhost`/`127.0.0.1` on an allowed port. If not, Pinpoint shows a brief badge (`!`) and does not inject.
   - If allowed, `background.ts` sends `PINPOINT_TOGGLE` to the tab; if the content script isn't injected yet, it injects `content-scripts/content.js` via `browser.scripting.executeScript` and then sends `PINPOINT_TOGGLE`.

2. **Shadow DOM Isolation**
   - All in-page UI (`HighlightOverlay`, `Badge`, `CommentPopover`, `Toolbar`, `PromptModal`) renders inside a Shadow DOM via WXT's `createShadowRootUi` with `cssInjectionMode: 'ui'`.
   - Tailwind CSS is imported in `src/entrypoints/content/index.tsx` so styles are injected into the shadow root only, preventing any CSS leakage in either direction.
   - All Pinpoint UI elements live inside the shadow host (`pinpoint-ui`), which is ignored by the element picker.

3. **Pure Extraction & Prompt Modules**
   - `src/lib/extract/`: Pure TypeScript functions for:
     - `selector.ts`: Stable CSS selector generation (`data-testid`/`data-test`/`data-cy` -> unique `id` -> ARIA/role+text -> short unique CSS path) verified with `document.querySelectorAll`.
     - `source-location.ts`: `data-source`/`data-pinpoint-src`, React fiber (`__reactFiber$...`, `_debugSource`, `_debugOwner`), Vue (`__vueParentComponent`), Svelte (`__svelte_meta`).
     - `styles.ts`: Allowlisted computed styles, omitting browser defaults.
     - `context.ts`: Full element context (text, attributes, redacted inputs, truncated outerHTML, bounding box, parent/sibling context, page path/title).
   - `src/lib/prompt/`: Pure `generatePrompt(changes, options)` supporting `compact` and `detailed` modes, grouping multi-selected elements under a single change.

4. **Session Persistence**
   - Selections are stored per-tab/per-URL in `chrome.storage.session` so hot-reloads and page refreshes preserve queued changes.
   - On reload, Pinpoint attempts to re-find elements by their stored selector and warns if any are missing.
