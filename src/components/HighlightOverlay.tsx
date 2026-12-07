import React, { useEffect, useState } from 'react';

interface RectInfo {
  top: number;
  left: number;
  width: number;
  height: number;
  label: string;
}

interface HighlightOverlayProps {
  element: HTMLElement | null;
  color?: 'blue' | 'amber';
  showLabel?: boolean;
}

function getElementLabel(el: HTMLElement): string {
  const tag = el.tagName.toLowerCase();
  const cls =
    typeof el.className === 'string'
      ? el.className
          .trim()
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 2)
          .map((c) => `.${c}`)
          .join('')
      : '';
  const rect = el.getBoundingClientRect();
  return `${tag}${cls}  ${Math.round(rect.width)}×${Math.round(rect.height)}`;
}

export const HighlightOverlay: React.FC<HighlightOverlayProps> = ({
  element,
  color = 'blue',
  showLabel = true,
}) => {
  const [rect, setRect] = useState<RectInfo | null>(null);

  useEffect(() => {
    if (!element || !element.isConnected) {
      setRect(null);
      return;
    }

    let rafId = 0;
    const update = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        if (!element.isConnected) {
          setRect(null);
          return;
        }
        const r = element.getBoundingClientRect();
        setRect({
          top: r.top,
          left: r.left,
          width: r.width,
          height: r.height,
          label: getElementLabel(element),
        });
      });
    };

    update();
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    const ro = new ResizeObserver(update);
    ro.observe(element);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
      ro.disconnect();
    };
  }, [element]);

  if (!rect) return null;

  const isAmber = color === 'amber';
  const borderClass = isAmber
    ? 'border-amber-500'
    : 'border-blue-500';
  const badgeClass = isAmber ? 'bg-amber-600 text-white' : 'bg-blue-600 text-white';

  const labelTop = rect.top > 26 ? rect.top - 24 : rect.top + rect.height + 4;

  return (
    <div className="pointer-events-none fixed inset-0 z-[2147483640]">
      <div
        className={`fixed border-2 rounded-sm transition-all duration-75 ${borderClass}`}
        style={{
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height,
        }}
      />
      {showLabel && (
        <div
          className={`fixed px-1.5 py-0.5 text-[11px] font-mono rounded whitespace-nowrap ${badgeClass}`}
          style={{
            top: Math.max(4, Math.min(labelTop, window.innerHeight - 24)),
            left: Math.max(4, Math.min(rect.left, window.innerWidth - 220)),
          }}
        >
          {rect.label}
        </div>
      )}
    </div>
  );
};
