# Pinpoint — Change History

## Phase 1
- Scaffolded WXT + React 19 + TypeScript (strict) + Tailwind CSS + Vitest project.
- Configured `wxt.config.ts` with `activeTab`, `scripting`, `storage` permissions and `Alt+Shift+P` command.
- Added `src/lib/settings.ts` with port-scoping (`allowedPorts`, default `[3000]`) and `src/entrypoints/background.ts` for on-demand injection.
- Added Shadow DOM UI mount (`createShadowRootUi`) and `HighlightOverlay`.

## Phase 2
- Added `CommentPopover`, `Badge` (numbered 1, 2, 3...), `Toolbar` (bottom-center Cancel/Done + counter), multi-select (`Shift+click`), and `Esc` key handling.

## Phase 3
- Implemented pure context extraction in `src/lib/extract/` (`selector.ts`, `source-location.ts`, `styles.ts`, `context.ts`) with password/input redaction.
- Added unit tests in `tests/extract.test.ts`.

## Phase 4
- Implemented `generatePrompt` in `src/lib/prompt/index.ts` (compact & detailed modes, multi-select grouping) with unit tests in `tests/prompt.test.ts`.
- Added `PromptModal` with auto-copy to clipboard.
- Added `chrome.storage.session` persistence in `src/lib/session.ts`.
- Added Options page (`src/entrypoints/options/`) for allowed ports, prompt style, shortcut info, and ignore selectors.
- Added `README.md` and `test-page/index.html`.
