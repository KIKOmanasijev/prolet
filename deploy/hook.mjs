/** GitHub calls this after every push. A call with the right signature for main starts the update; nothing in it is ever executed. */
import { createHmac, timingSafeEqual } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import http from 'node:http';

const secret = process.env.HOOK_SECRET, port = 3102;
if (!secret) throw new Error('HOOK_SECRET is missing');
http.createServer((req, res) => {
  const end = (code, text) => { res.writeHead(code, { 'content-type': 'text/plain' }).end(`${text}\n`); };
  if (req.method !== 'POST') return end(405, 'POST only');
  const parts = []; let size = 0;
  req.on('data', (d) => { size += d.length; if (size > 5_000_000) req.destroy(); else parts.push(d); });
  req.on('end', () => {
    const body = Buffer.concat(parts), want = Buffer.from(`sha256=${createHmac('sha256', secret).update(body).digest('hex')}`), got = Buffer.from(String(req.headers['x-hub-signature-256'] ?? ''));
    if (got.length !== want.length || !timingSafeEqual(got, want)) return end(403, 'wrong signature');
    if (req.headers['x-github-event'] === 'ping') return end(200, 'pong');
    let ref; try { ref = JSON.parse(body.toString()).ref; } catch { return end(400, 'not JSON'); }
    if (req.headers['x-github-event'] !== 'push' || ref !== 'refs/heads/main') return end(200, 'not for me');
    writeFileSync('/run/prolet-hook/push', `${Date.now()}\n`); // prolet-hook.path sees this and starts the update
    console.log('push to main');
    end(202, 'updating');
  });
}).listen(port, '127.0.0.1', () => console.log(`waiting for GitHub on 127.0.0.1:${port}`));
