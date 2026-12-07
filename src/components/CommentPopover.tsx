import React, { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { usePinpointStore } from '../lib/store';
import { generatePrompt } from '../lib/prompt';
import { getSettings } from '../lib/settings';
import { sendToBridge } from '../lib/bridge';

export const CommentPopover: React.FC = () => {
  const draft = usePinpointStore((s) => s.draft);
  const setDraftComment = usePinpointStore((s) => s.setDraftComment);
  const saveDraft = usePinpointStore((s) => s.saveDraft);
  const removeDraftOrChange = usePinpointStore((s) => s.removeDraftOrChange);
  const closeDraft = usePinpointStore((s) => s.closeDraft);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [pos, setPos] = useState<{ top: number; left: number }>({
    top: 80,
    left: 80,
  });

  const anchorEl = draft?.elements[0]?.element ?? null;

  useEffect(() => {
    if (!draft) return;
    const timer = setTimeout(() => textareaRef.current?.focus(), 20);
    return () => clearTimeout(timer);
  }, [draft?.elements.length, draft?.editingChangeId]);

  useEffect(() => {
    if (!draft) return;

    let rafId = 0;
    const updatePosition = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const popWidth = 320;
        const popHeight = 200;
        const margin = 12;

        if (!anchorEl || !anchorEl.isConnected) {
          setPos({
            top: Math.max(margin, (window.innerHeight - popHeight) / 2),
            left: Math.max(margin, (window.innerWidth - popWidth) / 2),
          });
          return;
        }

        const r = anchorEl.getBoundingClientRect();
        let top = r.bottom + 8;
        if (top + popHeight > window.innerHeight - margin) {
          top = r.top - popHeight - 8;
        }
        top = Math.max(margin, Math.min(top, window.innerHeight - popHeight - margin));

        let left = r.left;
        left = Math.max(margin, Math.min(left, window.innerWidth - popWidth - margin));

        setPos({ top, left });
      });
    };

    updatePosition();
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);
    const ro = anchorEl ? new ResizeObserver(updatePosition) : null;
    if (anchorEl && ro) ro.observe(anchorEl);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
      ro?.disconnect();
    };
  }, [draft, anchorEl]);

  if (!draft) return null;

  const count = draft.elements.length;
  const firstCtx = draft.elements[0]?.context;
  const label =
    count > 1
      ? `${count} elements selected`
      : firstCtx
        ? `${firstCtx.tag}${firstCtx.classes.length ? '.' + firstCtx.classes.slice(0, 2).join('.') : ''}`
        : 'Element';

  return (
    <div
      className="pointer-events-auto fixed z-[2147483645] w-80 rounded-xl border border-gray-900/15 bg-gray-100/90 p-3 text-gray-900 backdrop-blur-[4px]"
      style={{ top: pos.top, left: pos.left }}
      role="dialog"
      aria-label="Describe UI change"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="truncate font-mono text-xs font-medium text-blue-600">
          {label}
        </span>
      </div>

      <textarea
        ref={textareaRef}
        value={draft.comment}
        onChange={(e) => setDraftComment(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            saveDraft();
          } else if (e.key === 'Escape') {
            e.preventDefault();
            closeDraft();
          }
        }}
        placeholder="Describe the change you want (Enter to save, Shift+Enter for newline)..."
        rows={3}
        className="w-full resize-none rounded-lg border border-gray-900/15 bg-white/90 p-2 text-sm text-gray-900 placeholder-gray-500 backdrop-blur-[4px] focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
      />

      <div className="mt-2.5 flex items-center justify-end gap-1.5">
        <button
          type="button"
          onClick={removeDraftOrChange}
          title={draft.editingChangeId ? 'Remove comment' : 'Discard'}
          aria-label={draft.editingChangeId ? 'Remove comment' : 'Discard'}
          className="flex h-7 w-7 items-center justify-center rounded-lg border border-gray-900/15 bg-gray-900/10 text-xs font-bold text-gray-900 backdrop-blur-[4px] hover:border-red-400/50 hover:bg-red-500/20 hover:text-red-600 focus:outline-none focus:ring-2 focus:ring-red-500/40"
        >
          ✕
        </button>
        <button
          type="button"
          onClick={saveDraft}
          disabled={!draft.comment.trim()}
          title="Save comment (Enter)"
          aria-label="Save comment"
          className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600/90 text-xs font-bold text-white backdrop-blur-[4px] hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          ✓
        </button>
        <button
          type="button"
          onClick={async () => {
            if (!draft.comment.trim() || sending) return;
            setSending(true);
            setSendError('');
            try {
              const settings = await getSettings();
              const prompt = generatePrompt(
                [
                  {
                    id: draft.editingChangeId ?? 'single',
                    number: 1,
                    comment: draft.comment.trim(),
                    elements: draft.elements,
                    createdAt: Date.now(),
                  },
                ],
                { style: settings.promptStyle }
              );
              await sendToBridge(prompt);
              removeDraftOrChange();
            } catch (err) {
              setSendError(
                err instanceof Error ? err.message : 'Failed to send'
              );
            } finally {
              setSending(false);
            }
          }}
          disabled={!draft.comment.trim() || sending}
          title="Send to MCP bridge"
          aria-label="Send to MCP bridge"
          className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600/90 text-white backdrop-blur-[4px] hover:bg-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </div>
      {sendError && (
        <p className="mt-1.5 text-[11px] font-medium text-red-600">
          {sendError}
        </p>
      )}
    </div>
  );
};
