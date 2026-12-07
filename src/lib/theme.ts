import { useEffect, useState } from 'react';

export type PageTheme = 'light' | 'dark';

function parseRgb(color: string): [number, number, number, number] | null {
  const match = color.match(
    /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/
  );
  if (!match) return null;
  return [
    Number(match[1]),
    Number(match[2]),
    Number(match[3]),
    match[4] !== undefined ? Number(match[4]) : 1,
  ];
}

function getLuminance(r: number, g: number, b: number): number {
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

export function detectPageTheme(): PageTheme {
  if (typeof window === 'undefined' || !document.body) return 'light';

  for (const el of [document.body, document.documentElement]) {
    const bg = window.getComputedStyle(el).backgroundColor;
    const parsed = parseRgb(bg);
    if (parsed && parsed[3] > 0.1) {
      return getLuminance(parsed[0], parsed[1], parsed[2]) < 0.5
        ? 'dark'
        : 'light';
    }
  }

  return 'light';
}

export function usePageTheme(): PageTheme {
  const [theme, setTheme] = useState<PageTheme>(() => detectPageTheme());

  useEffect(() => {
    setTheme(detectPageTheme());
    const observer = new MutationObserver(() => {
      setTheme(detectPageTheme());
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'style', 'data-theme'],
    });
    if (document.body) {
      observer.observe(document.body, {
        attributes: true,
        attributeFilter: ['class', 'style', 'data-theme'],
      });
    }
    return () => observer.disconnect();
  }, []);

  return theme;
}
