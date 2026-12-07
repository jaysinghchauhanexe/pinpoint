import React, { useRef, useState } from 'react';
import { GripVertical, Send } from 'lucide-react';
import { usePinpointStore } from '../lib/store';

interface ToolbarProps {
  onDone: () => void;
  onSend: () => Promise<void>;
  onCancel: () => void;
}

export const Toolbar: React.FC<ToolbarProps> = ({ onDone, onSend, onCancel }) => {
  const changes = usePinpointStore((s) => s.changes);
  const showCancelConfirm = usePinpointStore((s) => s.showCancelConfirm);
  const setShowCancelConfirm = usePinpointStore((s) => s.setShowCancelConfirm);

  const [collapsed, setCollapsed] = useState(false);
  const [sending, setSending] = useState(false);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const count = changes.length;

  const onDragHandlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: offset.x,
      origY: offset.y,
    };
  };

  const onDragHandlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragRef.current) return;
    setOffset({
      x: dragRef.current.origX + (e.clientX - dragRef.current.startX),
      y: dragRef.current.origY + (e.clientY - dragRef.current.startY),
    });
  };

  const onDragHandlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragRef.current) return;
    dragRef.current = null;
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  return (
    <div
      className="pointer-events-auto fixed bottom-5 left-1/2 z-[2147483646] select-none"
      style={{
        transform: `translate(calc(-50% + ${offset.x}px), ${offset.y}px)`,
      }}
    >
      {showCancelConfirm && !collapsed ? (
        <div
          className="flex items-center gap-3 rounded-full border border-red-500/40 bg-gray-100/90 px-4 py-2 text-gray-900 backdrop-blur-[4px] transition-all duration-200 ease-out"
          role="alertdialog"
          aria-label="Confirm discard changes"
        >
          <span className="text-xs font-medium">
            Discard {count} queued {count === 1 ? 'change' : 'changes'}?
          </span>
          <button
            type="button"
            onClick={() => setShowCancelConfirm(false)}
            className="rounded-full bg-gray-900/10 px-3 py-1 text-xs font-medium text-gray-900 backdrop-blur-[4px] hover:bg-gray-900/15 focus:outline-none focus:ring-2 focus:ring-gray-400/40"
          >
            Keep editing
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full bg-red-600/90 px-3 py-1 text-xs font-medium text-white backdrop-blur-[4px] hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-500/50"
          >
            Discard all
          </button>
        </div>
      ) : (
        <div
          className={`flex items-center rounded-full border border-gray-900/15 bg-gray-100/90 text-gray-900 backdrop-blur-[4px] transition-all duration-200 ease-out ${
            collapsed ? 'h-10 w-10 justify-center p-0' : 'gap-2.5 px-3 py-1.5'
          }`}
        >
          {/* Logo icon (expands when collapsed) */}
          <button
            type="button"
            onClick={() => {
              if (collapsed) setCollapsed(false);
            }}
            title={collapsed ? 'Expand Pinpoint toolbar' : 'Pinpoint'}
            aria-label={collapsed ? 'Expand Pinpoint toolbar' : 'Pinpoint'}
            className={`relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-transform duration-200 ${
              collapsed
                ? 'cursor-pointer hover:scale-110 focus:outline-none focus:ring-2 focus:ring-blue-500/50'
                : 'cursor-default'
            }`}
          >
            <span className="h-3 w-3 rounded-full bg-blue-500" />
            {collapsed && count > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white">
                {count}
              </span>
            )}
          </button>

          {/* Expandable controls */}
          <div
            className={`flex items-center gap-2.5 overflow-hidden whitespace-nowrap transition-all duration-200 ease-out ${
              collapsed
                ? 'max-w-0 opacity-0 pointer-events-none'
                : 'max-w-[420px] opacity-100'
            }`}
          >
            <span className="rounded-full bg-gray-900/10 px-2.5 py-0.5 text-xs font-medium text-gray-900 backdrop-blur-[4px]">
              {count} {count === 1 ? 'change' : 'changes'}
            </span>

            <div className="h-4 w-px bg-gray-900/15" />

            <button
              type="button"
              onClick={() => {
                if (count > 0) {
                  setShowCancelConfirm(true);
                } else {
                  onCancel();
                }
              }}
              className="rounded-full bg-gray-900/10 px-3 py-1 text-xs font-medium text-gray-900 backdrop-blur-[4px] hover:bg-gray-900/15 focus:outline-none focus:ring-2 focus:ring-gray-400/40"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={onDone}
              disabled={count === 0}
              className="rounded-full bg-blue-600/90 px-3.5 py-1 text-xs font-medium text-white backdrop-blur-[4px] hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Copy
            </button>

            <button
              type="button"
              onClick={async () => {
                if (count === 0 || sending) return;
                setSending(true);
                try {
                  await onSend();
                } finally {
                  setSending(false);
                }
              }}
              disabled={count === 0 || sending}
              title="Send to MCP bridge"
              aria-label="Send to MCP bridge"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-600/90 text-white backdrop-blur-[4px] hover:bg-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setCollapsed(true)}
              title="Minimize toolbar"
              aria-label="Minimize toolbar"
              className="flex h-6 w-6 items-center justify-center rounded-full bg-gray-900/10 text-xs font-bold text-gray-700 hover:bg-gray-900/15 hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-400/40"
            >
              −
            </button>

            <button
              type="button"
              onPointerDown={onDragHandlePointerDown}
              onPointerMove={onDragHandlePointerMove}
              onPointerUp={onDragHandlePointerUp}
              title="Drag toolbar"
              aria-label="Drag toolbar"
              className="flex h-6 w-6 cursor-grab items-center justify-center rounded-full text-gray-600 hover:bg-gray-900/10 hover:text-gray-900 active:cursor-grabbing focus:outline-none"
            >
              <GripVertical className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
