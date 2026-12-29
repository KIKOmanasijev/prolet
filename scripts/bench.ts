/**
 * How heavy is the page? Numbers that can be repeated, from a finished build, served the way Vercel does it
 * (HTTP/2, brotli, the headers of vercel.json). A town must be running: TOWN=3301 npx tsx server/dev.ts
 *   npx tsx scripts/bench.ts load  [dist]          time, bytes and requests until Enter works and until the 3D view shows
 *   npx tsx scripts/bench.ts run   [dist]          draw calls, triangles, memory and frame time in a few spots
 *   npx tsx scripts/bench.ts why   [dist]          what the main thread does until the 3D view shows (build with --minify false to read the names)
 *   npx tsx scripts/bench.ts shots [dist] [folder] the same spots as pictures, by day and by night, in both views
 * PORT (5301), TOWN (3301), ONLY=word picks spots, SOFT=1 draws without a graphics card, PHONE=1 is a small touch screen.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import http2 from 'node:http2';
import net from 'node:net';
import { homedir, tmpdir } from 'node:os';
import { brotliCompressSync, constants } from 'node:zlib';
import { chromium, type Browser, type Page } from 'playwright-core';
import { MAP } from '../shared/protocol.js';
import { OX, OY } from '../shared/world.js';

const [what = 'load', dist = 'dist', folder = 'snapshots/bench'] = process.argv.slice(2), PORT = Number(process.env.PORT ?? 5301), TOWN = Number(process.env.TOWN ?? 3301), soft = !!process.env.SOFT, phone = !!process.env.PHONE;

/* ---------- a small Vercel ---------- */
const tls = mkdtempSync(`${tmpdir()}/prolet-bench-`);
execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', '/CN=localhost', '-keyout', `${tls}/key`, '-out', `${tls}/cert`], { stdio: 'ignore' });
const rules = (JSON.parse(readFileSync('vercel.json', 'utf8')).headers ?? []) as { source: string; headers: { key: string; value: string }[] }[];
const TYPES: Record<string, string> = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png', woff2: 'font/woff2', woff: 'font/woff', glb: 'model/gltf-binary', bin: 'application/octet-stream' };
const packed = new Map<string, Buffer>();
const server = http2.createSecureServer({ key: readFileSync(`${tls}/key`), cert: readFileSync(`${tls}/cert`), allowHTTP1: true }, (req, res) => {
  const path = req.url.split('?')[0], file = `${dist}${path === '/' ? '/index.html' : path}`, end = file.split('.').pop()!;
  if (path.includes('..') || !existsSync(file)) { res.statusCode = 404; return res.end('nothing here'); }
  let body: Buffer = readFileSync(file);
  res.setHeader('content-type', TYPES[end] ?? 'application/octet-stream'); res.setHeader('cache-control', 'public, max-age=0, must-revalidate');
  for (const r of rules) if (new RegExp(`^${r.source}$`).test(path)) for (const h of r.headers) res.setHeader(h.key, h.value);
  if (/^(html|js|css|json|svg)$/.test(end)) { if (!packed.has(file)) packed.set(file, brotliCompressSync(body, { params: { [constants.BROTLI_PARAM_QUALITY]: 6 } })); body = packed.get(file)!; res.setHeader('content-encoding', 'br'); }
  res.end(body);
});
server.on('upgrade', (req, socket, head) => {
  const to = net.connect(TOWN, '127.0.0.1', () => { to.write(`${req.method} ${req.url} HTTP/1.1\r\n${Object.entries(req.headers).map(([k, v]) => `${k}: ${v}`).join('\r\n')}\r\n\r\n`); to.write(head); socket.pipe(to).pipe(socket); });
  to.on('error', () => socket.destroy()); socket.on('error', () => to.destroy());
});
await new Promise<void>((ok) => server.listen(PORT, ok));
const url = `https://localhost:${PORT}/`;

/* ---------- the browser ---------- */
const root = `${homedir()}/Library/Caches/ms-playwright`;
const find = (dir: string, depth = 6): string | undefined => {
  for (const f of readdirSync(dir, { withFileTypes: true })) {
    const p = `${dir}/${f.name}`;
    if (f.isFile() && /^(Google Chrome for Testing|Chromium|chrome-headless-shell|headless_shell)$/.test(f.name)) return p;
    if (f.isDirectory() && depth && !/Frameworks|Resources/.test(f.name)) { const r = find(p, depth - 1); if (r) return r; }
  }
};
const exe = readdirSync(root).filter((d) => d.startsWith('chromium-')).map((d) => find(`${root}/${d}`)).find((p) => p && existsSync(p));
const launch = (): Promise<Browser> => chromium.launch({ executablePath: exe, args: ['--headless=new', '--mute-audio', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--js-flags=--expose-gc', ...(soft ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=metal', '--ignore-gpu-blocklist'])] });
let browser = await launch();

/** Runs in the page before anything else: notes when things happen and counts what the graphics card is given. */
function spy() {
  const w = window as any, now = () => performance.now(), marks: Record<string, number> = {}; w.__marks = marks;
  Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false });
  const real = Intl.DateTimeFormat.prototype.formatToParts;
  Intl.DateTimeFormat.prototype.formatToParts = function (d) { return real.call(this, d).map((p) => (p.type === 'hour' && w.__hour !== undefined ? { ...p, value: String(w.__hour) } : p.type === 'minute' && w.__hour !== undefined ? { ...p, value: '00' } : p)); };
  w.__long = []; try { new PerformanceObserver((l) => l.getEntries().forEach((e) => w.__long.push([e.startTime, e.duration]))).observe({ type: 'longtask', buffered: true }); } catch { /* older */ }
  const g = { calls: 0, tris: 0, tex: 0, buf: 0, texes: 0, programs: 0, frames: 0, cpu: 0 }; w.__gl = g;
  const P = WebGL2RenderingContext.prototype as any, sizes = new Map<any, number>(), bound = new Map<any, any>(), wrap = (n: string, f: (a: any[], self: any, r: any) => void) => { const o = P[n]; P[n] = function (...a: any[]) { const r = o.apply(this, a); f(a, this, r); return r; }; };
  const tri = (mode: number, n: number) => (mode === 4 ? n / 3 : mode === 5 || mode === 6 ? n - 2 : 0);
  wrap('drawElements', (a) => { g.calls++; g.tris += tri(a[0], a[1]); marks.draw ??= now(); }); wrap('drawArrays', (a) => { g.calls++; g.tris += tri(a[0], a[2]); });
  wrap('drawElementsInstanced', (a) => { g.calls++; g.tris += tri(a[0], a[1]) * a[4]; }); wrap('drawArraysInstanced', (a) => { g.calls++; g.tris += tri(a[0], a[2]) * a[3]; }); wrap('linkProgram', () => { g.programs++; });
  const per = (f: number) => (({ 0x8229: 1, 0x822b: 2, 0x8058: 4, 0x8c43: 4, 0x881a: 8, 0x8814: 16, 0x81a6: 4, 0x8cac: 4, 0x88f0: 4, 0x81a5: 2, 0x8c3a: 4, 0x8051: 3, 0x822d: 2, 0x822f: 4, 0x8230: 8, 0x1908: 4, 0x8d62: 2 }) as any)[f] ?? 4;
  const slot = (t: number) => (t >= 0x8515 && t <= 0x851a ? 0x8513 : t), note = (o: any, k: 'tex' | 'buf', n: number) => { if (!o) return; g[k] += n - (sizes.get(o) ?? 0); sizes.set(o, n); };
  wrap('bindTexture', (a) => bound.set(a[0], a[1])); wrap('createTexture', () => { g.texes++; }); wrap('deleteTexture', (a) => { if (a[0]) { note(a[0], 'tex', 0); g.texes--; } });
  const levels = (n: number) => { let s = 0; for (let i = 0; i < n; i++) s += 1 / 4 ** i; return s; };
  wrap('texStorage2D', (a) => note(bound.get(slot(a[0])), 'tex', a[3] * a[4] * per(a[2]) * levels(a[1]) * (a[0] === 0x8513 ? 6 : 1))); wrap('texStorage3D', (a) => note(bound.get(a[0]), 'tex', a[3] * a[4] * a[5] * per(a[2]) * levels(a[1])));
  wrap('texImage2D', (a) => { if (a.length >= 9 && a[1] === 0) note(bound.get(slot(a[0])), 'tex', a[3] * a[4] * per(a[2])); });
  wrap('bindRenderbuffer', (a) => bound.set('rb', a[1])); wrap('deleteRenderbuffer', (a) => note(a[0], 'tex', 0)); wrap('renderbufferStorage', (a) => note(bound.get('rb'), 'tex', a[2] * a[3] * per(a[1]))); wrap('renderbufferStorageMultisample', (a) => note(bound.get('rb'), 'tex', a[3] * a[4] * per(a[2]) * Math.max(1, a[1])));
  wrap('bindBuffer', (a) => bound.set(a[0], a[1])); wrap('bufferData', (a) => note(bound.get(a[0]), 'buf', typeof a[1] === 'number' ? a[1] : a[1]?.byteLength ?? 0)); wrap('deleteBuffer', (a) => note(a[0], 'buf', 0));
  const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => raf((t) => { const s = now(); f(t); g.cpu += now() - s; g.frames++; });
  const look = () => { const e = document.querySelector<HTMLButtonElement>('#enter'), v = document.querySelector<HTMLElement>('#world'); if (e && !e.disabled) marks.enter ??= now(); if (v && !v.hidden && marks.draw) marks.solid ??= now(); if (!marks.enter || !marks.solid) setTimeout(look, 15); }; look();
}
const size = phone ? { width: 390, height: 780 } : { width: 1280, height: 800 };
async function open(o: { hour: number; at?: { x: number; y: number; dir: number }; view?: string }) {
  const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: size, deviceScaleFactor: phone ? 2 : 1, hasTouch: phone, isMobile: phone, permissions: ['microphone'] }), page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
  page.on('pageerror', (e) => console.log('   page error:', e.message)); page.on('console', (m) => { if (/error|warn/.test(m.type()) && !/swiftshader|ReadPixels|AudioContext/i.test(m.text())) console.log('   says:', m.text().slice(0, 200)); });
  await page.addInitScript(`window.__name = (f) => f; window.__hour = ${o.hour}; (${spy.toString()})();`);
  if (o.at) await page.addInitScript(([me, view]) => {
    localStorage.setItem('prolet', JSON.stringify({ name: 'Bench', look: [0, 0, 1, 1, 0, 1, 0], view, music: false, around: 0 }));
    if (!sessionStorage.getItem('been')) { sessionStorage.setItem('been', '1'); sessionStorage.setItem('prolet-resume', JSON.stringify({ at: Date.now(), me })); }
  }, [{ map: MAP, x: o.at.x, y: o.at.y, dir: o.at.dir, table: null, seat: null, drink: null, laptop: false, bank: false, wantMic: false, car: null, carSeat: null }, o.view ?? '3d'] as const);
  return { ctx, page, cdp };
}
const until = (page: Page, mark: string, timeout = 90_000) => page.waitForFunction((m) => (window as any).__marks[m], mark, { timeout, polling: 20 }).then((h) => h.jsonValue() as Promise<number>);

/** x and y from Prolet's corner; dir 0 looks to the south, 1 west, 2 east, 3 north. */
const SPOTS: [string, number, number, number][] = [['street', 14.5, -8, 0], ['bar', 12, 7, 1], ['park', -8, -40, 3], ['square', 5, -66, 3], ['river', -24, 30, 3]];
const spots = SPOTS.filter(([n]) => !process.env.ONLY || n.includes(process.env.ONLY));
const mb = (n: number) => (n / 1048576).toFixed(2), line = (...c: (string | number)[]) => console.log(c.map((x, i) => String(x)[i ? 'padStart' : 'padEnd'](i ? 11 : 26)).join(''));

if (what === 'load') {
  // A new browser every time, so nothing is left in a cache; the middle one of TIMES (3) tries counts
  line('', 'Enter ms', 'MB', 'requests', '3D ms', 'MB', 'requests', 'blocked ms', 'longest ms', 'all MB', 'requests');
  for (const [name, slowNet, cpu] of [['plain', false, 1], ['10 Mbit/s, 80 ms', true, 1], ['10 Mbit/s, 80 ms, CPU/4', true, 4]] as const) {
    if (process.env.ONLY && !name.includes(process.env.ONLY)) continue;
    const tries: number[][] = [];
    for (let i = 0; i < Number(process.env.TIMES ?? 3); i++) {
      await browser.close(); browser = await launch();
      const { page, cdp } = await open({ hour: 12 }); let bytes = 0, asked = 0;
      await cdp.send('Network.enable'); cdp.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; }); cdp.on('Network.requestWillBeSent', (e) => { if (!/^(data|blob)/.test(e.request.url)) asked++; });
      if (slowNet) await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 80, downloadThroughput: 10e6 / 8, uploadThroughput: 5e6 / 8 });
      if (cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
      await page.goto(url, { waitUntil: 'commit' });
      const a = await until(page, 'enter'), A = [bytes, asked], b = await until(page, 'solid'), B = [bytes, asked];
      await page.waitForTimeout(300); const long = ((await page.evaluate(() => (window as any).__long)) as [number, number][]).filter(([t]) => t < b).map(([, d]) => d);
      await page.waitForTimeout(slowNet ? 6000 : 3000);
      tries.push([a, ...A, b, ...B, long.reduce((s, d) => s + d, 0), Math.max(0, ...long), bytes, asked]);
    }
    const mid = tries[0].map((_, k) => tries.map((t) => t[k]).sort((p, q) => p - q)[tries.length >> 1]);
    line(name, ...mid.map((v, k) => ([1, 4, 8].includes(k) ? mb(v) : Math.round(v))));
  }
} else if (what === 'run') {
  line('', 'calls', 'triangles', 'fps', 'JS ms', 'textures', 'GPU tex MB', 'GPU buf MB', 'JS heap MB', 'programs');
  for (const [name, x, y, dir] of spots) for (const hour of [12, 23]) {
    const { ctx, page, cdp } = await open({ hour, at: { x: OX + x, y: OY + y, dir } });
    await page.goto(url); await until(page, 'solid'); await page.waitForTimeout(6000);
    const a = await page.evaluate(() => ({ ...(window as any).__gl, t: performance.now() })); await page.waitForTimeout(4000); const b = await page.evaluate(() => ({ ...(window as any).__gl, t: performance.now() })), n = b.frames - a.frames || 1;
    await page.evaluate(() => (window as any).gc?.()); const heap = await cdp.send('Runtime.getHeapUsage');
    line(`${name} ${hour}h`, Math.round((b.calls - a.calls) / n), Math.round((b.tris - a.tris) / n), (n / ((b.t - a.t) / 1000)).toFixed(1), ((b.cpu - a.cpu) / n).toFixed(2), b.texes, mb(b.tex), mb(b.buf), mb(heap.usedSize), b.programs);
    await ctx.close();
  }
} else if (what === 'why') {
  const { page, cdp } = await open({ hour: 12 }); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start');
  await page.goto(url, { waitUntil: 'commit' }); await until(page, 'solid'); await page.waitForTimeout(Number(process.env.MORE ?? 300)); const { profile } = await cdp.send('Profiler.stop');
  const byId = new Map(profile.nodes.map((n) => [n.id, n])), up = new Map<number, number>(), self = new Map<number, number>(); for (const n of profile.nodes) for (const c of n.children ?? []) up.set(c, n.id);
  profile.samples!.forEach((id, i) => self.set(id, (self.get(id) ?? 0) + profile.timeDeltas![i] / 1000));
  const own = new Map<string, number>(), all = new Map<string, number>(), name = (id: number) => { const f = byId.get(id)!.callFrame; return `${f.functionName || '(anonymous)'} ${f.url.split('/').pop()}:${f.lineNumber + 1}`; };
  for (const [id, ms] of self) { own.set(name(id), (own.get(name(id)) ?? 0) + ms); const seen = new Set<string>(); for (let q: number | undefined = id; q; q = up.get(q)) { const k = name(q); if (!seen.has(k)) { seen.add(k); all.set(k, (all.get(k) ?? 0) + ms); } } }
  for (const [title, m] of [['by itself', own], ['with what it calls', all]] as const) { console.log(title); for (const [k, ms] of [...m].sort((a, b) => b[1] - a[1]).slice(0, 45)) console.log(ms.toFixed(0).padStart(7), k); }
} else {
  mkdirSync(folder, { recursive: true });
  for (const view of ['3d', 'map']) for (const hour of [12, 23]) for (const [name, x, y, dir] of spots) {
    const { ctx, page } = await open({ hour, view, at: { x: OX + x, y: OY + y, dir } });
    await page.goto(url); if (view === '3d') await until(page, 'solid'); await page.waitForTimeout(view === '3d' ? 5000 : 3500);
    await page.addStyleTag({ content: '#toast, #place, #log { visibility: hidden }' });
    writeFileSync(`${folder}/${view}-${hour}-${name}.png`, await page.screenshot({ timeout: 60_000 })); await ctx.close();
  }
  console.log(`pictures in ${folder}`);
}
await browser.close(); process.exit(0);
