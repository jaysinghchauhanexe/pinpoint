import ReactDOM from 'react-dom/client';
import '../../styles/content.css';
import { App } from './App';
import { usePinpointStore } from '../../lib/store';
import { extractElementContext } from '../../lib/extract';
import { loadSessionChanges } from '../../lib/session';
import { getSettings, isUrlAllowed } from '../../lib/settings';

export const PINPOINT_HOST_TAG = 'pinpoint-ui';

function isPinpointElement(target: EventTarget | null): boolean {
  if (!(target instanceof Node)) return false;
  let curr: Node | null = target;
  while (curr) {
    if (
      curr instanceof Element &&
      curr.tagName.toLowerCase() === PINPOINT_HOST_TAG
    ) {
      return true;
    }
    curr = curr.parentNode ?? (curr instanceof ShadowRoot ? curr.host : null);
  }
  return false;
}

export default defineContentScript({
  matches: ['http://*/*'],
  cssInjectionMode: 'ui',

  async main(ctx) {
    // Register message listener immediately so on-demand injection never misses the first toggle
    browser.runtime.onMessage.addListener((msg: unknown) => {
      if ((msg as { type?: string } | null)?.type === 'PINPOINT_TOGGLE') {
        usePinpointStore.getState().toggleActive();
      }
    });

    const ui = await createShadowRootUi(ctx, {
      name: PINPOINT_HOST_TAG,
      position: 'inline',
      anchor: 'body',
      onMount(container) {
        const root = ReactDOM.createRoot(container);
        root.render(<App />);
        return root;
      },
      onRemove(root) {
        root?.unmount();
      },
    });

    ui.mount();

    loadSessionChanges().then((restored) => {
      if (restored.length > 0) {
        usePinpointStore.getState().setChanges(restored);
      }
    });

    let portAllowed = false;
    getSettings().then((s) => {
      portAllowed = isUrlAllowed(window.location.href, s.allowedPorts);
    });

    const onMouseMove = (e: MouseEvent) => {
      if (!portAllowed) return;
      const store = usePinpointStore.getState();
      if (!e.altKey) {
        if (store.hoveredElement) store.setHoveredElement(null);
        return;
      }
      if (isPinpointElement(e.target)) {
        store.setHoveredElement(null);
        return;
      }
      if (e.target instanceof HTMLElement) {
        store.setHoveredElement(e.target);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Alt') {
        const store = usePinpointStore.getState();
        if (store.hoveredElement) store.setHoveredElement(null);
      }
    };

    const onClick = (e: MouseEvent) => {
      if (!portAllowed) return;
      if (!e.altKey) return;
      if (isPinpointElement(e.target)) return;

      const store = usePinpointStore.getState();

      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();

      if (!store.isActive) {
        store.setActive(true);
      }

      if (e.target instanceof HTMLElement) {
        const el = e.target;
        const multiSelect = Boolean(store.draft) || e.shiftKey;
        store.selectElement(el, extractElementContext(el), multiSelect);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const store = usePinpointStore.getState();
      if (!store.isActive) return;

      e.preventDefault();
      e.stopPropagation();

      if (store.draft) {
        store.closeDraft();
      } else if (store.changes.length > 0) {
        store.setShowCancelConfirm(!store.showCancelConfirm);
      } else {
        store.resetAll();
      }
    };

    document.addEventListener('mousemove', onMouseMove, true);
    document.addEventListener('click', onClick, true);
    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('keyup', onKeyUp, true);

    ctx.onInvalidated(() => {
      document.removeEventListener('mousemove', onMouseMove, true);
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('keyup', onKeyUp, true);
    });
  },
});
