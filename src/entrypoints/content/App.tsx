import React, { useEffect } from 'react';
import { usePinpointStore } from '../../lib/store';
import { HighlightOverlay } from '../../components/HighlightOverlay';
import { Badge } from '../../components/Badge';
import { CommentPopover } from '../../components/CommentPopover';
import { Toolbar } from '../../components/Toolbar';
import { PromptModal } from '../../components/PromptModal';
import { generatePrompt } from '../../lib/prompt';
import { getSettings } from '../../lib/settings';
import { clearSessionChanges, saveSessionChanges } from '../../lib/session';
import { sendToBridge } from '../../lib/bridge';

class PinpointErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(err: unknown) {
    console.error('[Pinpoint] UI error:', err);
  }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

export const App: React.FC = () => {
  const isActive = usePinpointStore((s) => s.isActive);
  const hoveredElement = usePinpointStore((s) => s.hoveredElement);
  const draft = usePinpointStore((s) => s.draft);
  const changes = usePinpointStore((s) => s.changes);
  const promptModalOpen = usePinpointStore((s) => s.promptModalOpen);
  const editChange = usePinpointStore((s) => s.editChange);
  const resetAll = usePinpointStore((s) => s.resetAll);
  const setPromptModal = usePinpointStore((s) => s.setPromptModal);
  const setActive = usePinpointStore((s) => s.setActive);

  useEffect(() => {
    if (changes.length > 0) {
      saveSessionChanges(changes);
    }
  }, [changes]);

  if (!isActive && !promptModalOpen) return null;

  const handleDone = async () => {
    const settings = await getSettings();
    const prompt = generatePrompt(changes, { style: settings.promptStyle });
    await clearSessionChanges();
    setActive(false);
    setPromptModal(true, prompt);
  };

  const handleCancel = async () => {
    await clearSessionChanges();
    resetAll();
  };

  const handleSend = async () => {
    const settings = await getSettings();
    const prompt = generatePrompt(changes, { style: settings.promptStyle });
    await sendToBridge(prompt);
    await clearSessionChanges();
    resetAll();
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-[2147483640]">
      {isActive && (
        <>
          <HighlightOverlay element={hoveredElement} color="blue" />

          {changes.map((chg) => (
            <Badge key={chg.id} change={chg} onSelect={editChange} />
          ))}

          {draft?.elements.map((entry) =>
            entry.element ? (
              <HighlightOverlay
                key={entry.id}
                element={entry.element}
                color="amber"
              />
            ) : null
          )}

          <CommentPopover />
          <Toolbar onDone={handleDone} onSend={handleSend} onCancel={handleCancel} />
        </>
      )}

      <PromptModal />
    </div>
  );
};
