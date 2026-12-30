// Görünmez Edge açar, sayfada kod çalıştırır. Yalnızca kendi açtığını kapatır.
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
export async function edge() {
  const port = 9300 + Math.floor(Math.random() * 600);
  const p = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', ['--headless=new', '--remote-debugging-port=' + port, '--user-data-dir=' + mkdtempSync(path.join(tmpdir(), 'cizim-')), '--no-first-run', '--hide-scrollbars', 'about:blank']);
  let ws; for (let i = 0; i < 80 && !ws; i++) { await new Promise((r) => setTimeout(r, 200)); try { const t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page'); if (t) ws = new WebSocket(t.webSocketDebuggerUrl); } catch {} }
  await new Promise((r) => (ws.onopen = r));
  let id = 0; const cb = {};
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) cb[m.id]?.(m.result ?? m); };
  const send = (method, params = {}) => new Promise((r) => { cb[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
  const js = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? JSON.stringify(r)); return r.result?.value; };
  return { send, js, close: async () => { await send('Browser.close').catch(() => {}); p.kill(); } };
}
