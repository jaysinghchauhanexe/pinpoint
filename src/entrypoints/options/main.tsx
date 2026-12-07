import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import '../../styles/content.css';
import {
  DEFAULT_SETTINGS,
  getSettings,
  saveSettings,
  type PromptStyle,
} from '../../lib/settings';

const OptionsPage: React.FC = () => {
  const [ports, setPorts] = useState<number[]>(DEFAULT_SETTINGS.allowedPorts);
  const [portInput, setPortInput] = useState('');
  const [promptStyle, setPromptStyle] = useState<PromptStyle>('compact');
  const [ignoreText, setIgnoreText] = useState('');
  const [bridgeEnabled, setBridgeEnabled] = useState(false);
  const [bridgePort, setBridgePort] = useState(DEFAULT_SETTINGS.bridgePort);
  const [bridgeToken, setBridgeToken] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    getSettings().then((s) => {
      setPorts(s.allowedPorts);
      setPromptStyle(s.promptStyle);
      setIgnoreText(s.ignoreSelectors.join('\n'));
      setBridgeEnabled(s.bridgeEnabled);
      setBridgePort(s.bridgePort);
      setBridgeToken(s.bridgeToken);
    });
  }, []);

  const flashSaved = () => {
    setSavedMsg('Saved');
    setTimeout(() => setSavedMsg(''), 1800);
  };

  const addPort = async () => {
    const num = Number(portInput.trim());
    if (!Number.isInteger(num) || num < 1 || num > 65535) return;
    if (ports.includes(num)) {
      setPortInput('');
      return;
    }
    const next = [...ports, num].sort((a, b) => a - b);
    setPorts(next);
    setPortInput('');
    await saveSettings({ allowedPorts: next });
    flashSaved();
  };

  const removePort = async (port: number) => {
    const next = ports.filter((p) => p !== port);
    if (next.length === 0) return; // keep at least one port
    setPorts(next);
    await saveSettings({ allowedPorts: next });
    flashSaved();
  };

  const handleStyleChange = async (style: PromptStyle) => {
    setPromptStyle(style);
    await saveSettings({ promptStyle: style });
    flashSaved();
  };

  const handleIgnoreSave = async () => {
    const list = ignoreText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    await saveSettings({ ignoreSelectors: list });
    flashSaved();
  };

  const handleBridgeSave = async () => {
    await saveSettings({
      bridgeEnabled,
      bridgePort: Number(bridgePort) || DEFAULT_SETTINGS.bridgePort,
      bridgeToken: bridgeToken.trim(),
    });
    flashSaved();
  };

  return (
    <div className="mx-auto max-w-xl px-6 py-10">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Pinpoint Settings</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Configure allowed localhost ports, prompt format, and shortcuts.
          </p>
        </div>
        {savedMsg && (
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
            {savedMsg}
          </span>
        )}
      </div>

      <section className="mb-6 rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        <h2 className="mb-1 text-sm font-semibold">Allowed Localhost Ports</h2>
        <p className="mb-3 text-xs text-gray-500 dark:text-gray-400">
          Pinpoint only activates on <code>localhost</code> or{' '}
          <code>127.0.0.1</code> for these ports (default: <code>3000</code>).
        </p>

        <div className="mb-3 flex flex-wrap gap-2">
          {ports.map((p) => (
            <span
              key={p}
              className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
            >
              :{p}
              {ports.length > 1 && (
                <button
                  type="button"
                  onClick={() => removePort(p)}
                  aria-label={`Remove port ${p}`}
                  className="ml-0.5 text-blue-500 hover:text-blue-800 dark:hover:text-blue-200"
                >
                  ×
                </button>
              )}
            </span>
          ))}
        </div>

        <div className="flex gap-2">
          <input
            type="number"
            min={1}
            max={65535}
            value={portInput}
            onChange={(e) => setPortInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addPort()}
            placeholder="e.g. 5173"
            className="w-36 rounded-lg border border-gray-300 bg-gray-50 px-3 py-1.5 text-sm dark:border-gray-700 dark:bg-gray-800"
          />
          <button
            type="button"
            onClick={addPort}
            className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
          >
            Add port
          </button>
        </div>
      </section>

      <section className="mb-6 rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        <h2 className="mb-1 text-sm font-semibold">Prompt Style</h2>
        <p className="mb-3 text-xs text-gray-500 dark:text-gray-400">
          Choose how much element context is included in the generated prompt.
        </p>

        <div className="grid grid-cols-2 gap-3">
          {(['compact', 'detailed'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => handleStyleChange(mode)}
              className={`rounded-lg border p-3 text-left transition ${
                promptStyle === mode
                  ? 'border-blue-600 bg-blue-50/60 dark:border-blue-500 dark:bg-blue-950/30'
                  : 'border-gray-200 hover:border-gray-300 dark:border-gray-800'
              }`}
            >
              <div className="text-xs font-semibold capitalize">{mode}</div>
              <div className="mt-0.5 text-[11px] text-gray-500 dark:text-gray-400">
                {mode === 'compact'
                  ? 'Minimal fields, fewest tokens.'
                  : 'Adds outer HTML and all allowlisted styles.'}
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="mb-6 rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        <h2 className="mb-1 text-sm font-semibold">Keyboard Shortcut</h2>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Default: <kbd className="rounded border px-1.5 py-0.5 font-mono">Alt+Shift+P</kbd>. You can customize it at{' '}
          <code>chrome://extensions/shortcuts</code>.
        </p>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        <h2 className="mb-1 text-sm font-semibold">Ignore Selectors</h2>
        <p className="mb-2 text-xs text-gray-500 dark:text-gray-400">
          One CSS selector per line. Elements matching these will be ignored by the picker.
        </p>
        <textarea
          rows={3}
          value={ignoreText}
          onChange={(e) => setIgnoreText(e.target.value)}
          placeholder=".toast-container&#10;[data-devtools]"
          className="w-full rounded-lg border border-gray-300 bg-gray-50 p-2.5 font-mono text-xs dark:border-gray-700 dark:bg-gray-800"
        />
        <button
          type="button"
          onClick={handleIgnoreSave}
          className="mt-2 rounded-lg bg-gray-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-gray-800 dark:bg-gray-100 dark:text-gray-900"
        >
          Save ignore list
        </button>
      </section>

      <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold">Local MCP Bridge</h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Send prompts directly to your local MCP server over WebSocket (127.0.0.1 only).
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium">
            <input
              type="checkbox"
              checked={bridgeEnabled}
              onChange={(e) => setBridgeEnabled(e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-blue-600"
            />
            Enabled
          </label>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium">Port</label>
            <input
              type="number"
              value={bridgePort}
              onChange={(e) => setBridgePort(Number(e.target.value))}
              className="w-full rounded-lg border border-gray-300 bg-gray-50 px-3 py-1.5 text-sm dark:border-gray-700 dark:bg-gray-800"
            />
          </div>
          <div className="col-span-2">
            <label className="mb-1 block text-xs font-medium">Auth Token</label>
            <input
              type="password"
              value={bridgeToken}
              onChange={(e) => setBridgeToken(e.target.value)}
              placeholder="Paste token from bridge startup"
              className="w-full rounded-lg border border-gray-300 bg-gray-50 px-3 py-1.5 text-sm font-mono dark:border-gray-700 dark:bg-gray-800"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={handleBridgeSave}
          className="mt-3 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
        >
          Save bridge settings
        </button>
      </section>
    </div>
  );
};

ReactDOM.createRoot(document.getElementById('root')!).render(<OptionsPage />);
