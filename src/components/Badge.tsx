import React, { useEffect, useState } from 'react';
import type { PinpointChange } from '../lib/types';

interface BadgeProps {
  change: PinpointChange;
  onSelect: (changeId: string) => void;
}

interface BoxRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export const Badge: React.FC<BadgeProps> = ({ change, onSelect }) => {
  const [rects, setRects] = useState<BoxRect[]>([]);

  useEffect(() => {
    const elements = change.elements
      .map((e) => e.element)
      .filter((el): el is HTMLElement => Boolean(el && el.isConnected));

    if (elements.length === 0) {
      setRects([]);
      return;
    }

    let rafId = 0;
    const update = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const next: BoxRect[] = [];
        for (const el of elements) {
          if (!el.isConnected) continue;
          const r = el.getBoundingClientRect();
          next.push({
            top: r.top,
            left: r.left,
            width: r.width,
            height: r.height,
          });
        }
        setRects(next);
      });
    };

    update();
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    const ro = new ResizeObserver(update);
    for (const el of elements) ro.observe(el);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
      ro.disconnect();
    };
  }, [change.elements]);

  if (rects.length === 0) return null;

  return (
    <>
      {rects.map((r, idx) => (
        <React.Fragment key={`${change.id}-${idx}`}>
          <div
            className="pointer-events-none fixed z-[2147483641] rounded-sm border-2 border-emerald-500"
            style={{
              top: r.top,
              left: r.left,
              width: r.width,
              height: r.height,
            }}
          />
          {idx === 0 && (
            <button
              type="button"
              onClick={() => onSelect(change.id)}
              title={`Change #${change.number}: ${change.comment}`}
              aria-label={`Edit change ${change.number}`}
              className="pointer-events-auto fixed z-[2147483642] flex h-6 min-w-[24px] items-center justify-center rounded-full bg-emerald-600 px-1.5 text-xs font-bold text-white shadow-md ring-2 ring-white hover:bg-emerald-700 focus:outline-none focus:ring-blue-400 dark:ring-gray-900"
              style={{
                top: Math.max(4, r.top - 10),
                left: Math.max(4, r.left - 10),
              }}
            >
              {change.number}
            </button>
          )}
        </React.Fragment>
      ))}
    </>
  );
};
