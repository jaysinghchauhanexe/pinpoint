import React, { useEffect, useState } from 'react';
import { usePinpointStore } from '../lib/store';

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    ta.style.top = '-9999px';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export const PromptModal: React.FC = () => {
  const open = usePinpointStore((s) => s.promptModalOpen);
  const prompt = usePinpointStore((s) => s.generatedPrompt);
  const resetAll = usePinpointStore((s) => s.resetAll);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open || !prompt) return;
    copyToClipboard(prompt).then((ok) => setCopied(ok));
  }, [open, prompt]);

  if (!open) return null;

  const handleCopy = async () => {
    const ok = await copyToClipboard(prompt);
    setCopied(ok);
    if (ok) {
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-[2147483647] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Generated AI prompt"
    >
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-700 dark:bg-gray-900">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-3.5 dark:border-gray-800">
          <div>
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              Pinpoint Prompt Ready
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {copied
                ? 'Copied to clipboard — paste into your AI coding agent.'
                : 'Copy and paste this into your AI coding agent.'}
            </p>
          </div>
          <button
            type="button"
            onClick={resetAll}
            aria-label="Close modal"
            className="rounded-lg px-2 py-1 text-xs font-medium text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
          >
            Close
          </button>
        </div>

        <div className="flex-1 overflow-auto p-4">
          <pre className="whitespace-pre-wrap rounded-xl border border-gray-200 bg-gray-50 p-3.5 font-mono text-xs leading-relaxed text-gray-800 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-200">
            {prompt}
          </pre>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-gray-200 px-5 py-3 dark:border-gray-800">
          <button
            type="button"
            onClick={resetAll}
            className="rounded-lg px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            Done
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-medium text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
          >
            {copied ? 'Copied!' : 'Copy to clipboard'}
          </button>
        </div>
      </div>
    </div>
  );
};
