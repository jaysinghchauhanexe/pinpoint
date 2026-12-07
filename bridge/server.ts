import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { WebSocketServer } from 'ws';

const PORT = Number(process.env.PINPOINT_BRIDGE_PORT || 3098);
const TOKEN =
  process.env.PINPOINT_BRIDGE_TOKEN || crypto.randomBytes(16).toString('hex');
const AGENT_CMD = process.env.PINPOINT_AGENT_CMD || '';
const AGENT_CWD = process.env.PINPOINT_AGENT_CWD || process.cwd();
const PROMPT_FILE = path.join(os.tmpdir(), 'pinpoint-latest-prompt.txt');

let latestPrompt: string | null = null;
const waiters: Array<(prompt: string) => void> = [];

const wss = new WebSocketServer({ host: '127.0.0.1', port: PORT });

wss.on('error', (err: NodeJS.ErrnoException) => {
  if (err.code === 'EADDRINUSE') {
    console.error(
      `[Pinpoint Bridge] Port ${PORT} is already in use. Another bridge instance may be running.`
    );
  } else {
    console.error('[Pinpoint Bridge] WebSocket error:', err);
  }
});

wss.on('connection', (ws) => {
  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw.toString()) as {
        token?: string;
        prompt?: string;
      };
      if (msg.token !== TOKEN) {
        ws.send(JSON.stringify({ ok: false, error: 'Invalid token' }));
        return;
      }
      if (!msg.prompt) {
        ws.send(JSON.stringify({ ok: false, error: 'Empty prompt' }));
        return;
      }

      latestPrompt = msg.prompt;
      try {
        fs.writeFileSync(PROMPT_FILE, msg.prompt, 'utf8');
      } catch {
        // Ignore file write errors
      }
      while (waiters.length > 0) {
        const resolve = waiters.shift();
        resolve?.(msg.prompt);
      }

      if (AGENT_CMD) {
        const parts = AGENT_CMD.trim().split(/\s+/);
        const bin = parts[0]!;
        const args = [...parts.slice(1), msg.prompt];
        console.error(`[Pinpoint Bridge] Spawning: ${AGENT_CMD} (cwd: ${AGENT_CWD})`);
        const child = spawn(bin, args, {
          cwd: AGENT_CWD,
          shell: true,
          stdio: ['ignore', 'ignore', 'inherit'],
        });
        child.on('error', (err) => {
          console.error('[Pinpoint Bridge] Agent spawn error:', err);
        });
      }

      ws.send(JSON.stringify({ ok: true }));
    } catch {
      ws.send(JSON.stringify({ ok: false, error: 'Invalid JSON' }));
    }
  });
});

// Log startup info to stderr so stdout stays clean for MCP JSON-RPC
console.error(`[Pinpoint Bridge] WebSocket listening on ws://127.0.0.1:${PORT}`);
console.error(`[Pinpoint Bridge] Auth Token: ${TOKEN}`);

// Minimal MCP stdio server (JSON-RPC 2.0)
const rl = readline.createInterface({ input: process.stdin });

function sendRpc(id: unknown, result: unknown) {
  process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id, result }) + '\n');
}

rl.on('line', async (line) => {
  if (!line.trim()) return;
  let req: { id?: unknown; method?: string; params?: { name?: string } };
  try {
    req = JSON.parse(line);
  } catch {
    return;
  }

  if (req.method === 'initialize') {
    sendRpc(req.id, {
      protocolVersion: '2024-11-05',
      capabilities: { tools: {} },
      serverInfo: { name: 'pinpoint-bridge', version: '0.1.0' },
    });
  } else if (req.method === 'tools/list') {
    sendRpc(req.id, {
      tools: [
        {
          name: 'wait_for_pinpoint',
          description:
            'Wait until the user sends a prompt from the Pinpoint browser extension, then return it.',
          inputSchema: { type: 'object', properties: {} },
        },
        {
          name: 'get_latest_pinpoint',
          description:
            'Return the most recent prompt sent from the Pinpoint browser extension.',
          inputSchema: { type: 'object', properties: {} },
        },
      ],
    });
  } else if (req.method === 'tools/call') {
    const toolName = req.params?.name;
    if (toolName === 'get_latest_pinpoint') {
      let promptText = latestPrompt;
      if (!promptText) {
        try {
          if (fs.existsSync(PROMPT_FILE)) {
            promptText = fs.readFileSync(PROMPT_FILE, 'utf8');
          }
        } catch {
          // Ignore
        }
      }
      sendRpc(req.id, {
        content: [
          {
            type: 'text',
            text: promptText ?? 'No Pinpoint prompt received yet.',
          },
        ],
      });
    } else if (toolName === 'wait_for_pinpoint') {
      const prompt = await new Promise<string>((resolve) => {
        waiters.push(resolve);
      });
      sendRpc(req.id, {
        content: [{ type: 'text', text: prompt }],
      });
    }
  }
});
