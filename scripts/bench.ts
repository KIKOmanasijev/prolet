/**
 * How heavy is the page? Numbers that can be repeated, from a finished build, served the way Vercel does it
 * (HTTP/2, brotli, the headers of deploy/Caddyfile). A town must be running: TOWN=3301 npx tsx server/dev.ts
 *   npx tsx scripts/bench.ts load  [dist]          time, bytes and requests until Enter works and until the 3D view shows
 *   npx tsx scripts/bench.ts run   [dist]          draw calls, triangles, memory and frame time in a few spots
 *   npx tsx scripts/bench.ts cost  [dist]          what the graphics card spends its time on: the same picture with one thing after another left out
 *   npx tsx scripts/bench.ts parts [dist]          which part of the town has how many objects, and how many of them are drawn
 *   npx tsx scripts/bench.ts walk  [dist]          15 seconds on foot: late pictures, and how many pixels are drawn (STILL=1 stands, PROFILE=1 says where the time goes)
 *   npx tsx scripts/bench.ts why   [dist]          what the main thread does until the 3D view shows (build with --minify false to read the names)
 *   npx tsx scripts/bench.ts shots [dist] [folder] the same spots as pictures, by day and by night, in both views
 * PORT (5301), TOWN (3301), ONLY=word picks spots, SOFT=1 draws without a graphics card, PHONE=1 is a small touch screen,
 * SIZE=1280x800 and DPR=1 are the window, HZ=100 a faster screen, AT=600,330,2 another spot, WAIT=6000 how long it stands before it counts.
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

/* ---------- a small web server ---------- */
const tls = mkdtempSync(`${tmpdir()}/prolet-bench-`);
execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', '/CN=localhost', '-keyout', `${tls}/key`, '-out', `${tls}/cert`], { stdio: 'ignore' });
const TYPES: Record<string, string> = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png', woff2: 'font/woff2', woff: 'font/woff', glb: 'model/gltf-binary', bin: 'application/octet-stream' };
const packed = new Map<string, Buffer>();
const server = http2.createSecureServer({ key: readFileSync(`${tls}/key`), cert: readFileSync(`${tls}/cert`), allowHTTP1: true }, (req, res) => {
  const path = req.url.split('?')[0], file = `${dist}${path === '/' ? '/index.html' : path}`, end = file.split('.').pop()!;
  if (path.includes('..') || !existsSync(file)) { res.statusCode = 404; return res.end('nothing here'); }
  let body: Buffer = readFileSync(file);
  res.setHeader('content-type', TYPES[end] ?? 'application/octet-stream'); res.setHeader('cache-control', path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache');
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
const launch = (): Promise<Browser> => chromium.launch({ executablePath: exe, args: ['--headless=new', '--mute-audio', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--js-flags=--expose-gc', ...(process.env.HZ ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : []), ...(soft ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=metal', '--ignore-gpu-blocklist'])] });
let browser = await launch();

/** Runs in the page before anything else: notes when things happen and counts what the graphics card is given. */
function spy() {
  const w = window as any, now = () => performance.now(), marks: Record<string, number> = {}; w.__marks = marks; w.__bench = null;
  Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false });
  const real = Intl.DateTimeFormat.prototype.formatToParts;
  Intl.DateTimeFormat.prototype.formatToParts = function (d) { return real.call(this, d).map((p) => (p.type === 'hour' && w.__hour !== undefined ? { ...p, value: String(w.__hour) } : p.type === 'minute' && w.__hour !== undefined ? { ...p, value: '00' } : p)); };
  w.__long = []; try { new PerformanceObserver((l) => l.getEntries().forEach((e) => w.__long.push([e.startTime, e.duration]))).observe({ type: 'longtask', buffered: true }); } catch { /* older */ }
  const g = { calls: 0, tris: 0, tex: 0, buf: 0, texes: 0, programs: 0, frames: 0, cpu: 0, sent: 0, sends: 0, drawn: '', gpu: [] as number[], took: [] as number[] }; w.__gl = g;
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
  wrap('bindRenderbuffer', (a) => bound.set('rb', a[1])); wrap('deleteRenderbuffer', (a) => note(a[0], 'tex', 0)); wrap('renderbufferStorage', (a) => note(bound.get('rb'), 'tex', a[2] * a[3] * per(a[1]))); wrap('getQueryParameter', (a, _, r) => { if (a[1] === 0x8866 && r > 0) g.gpu.push(r / 1e6); }); wrap('renderbufferStorageMultisample', (a) => { if (a[3] > 64) g.drawn = `${a[3]}x${a[4]}`; note(bound.get('rb'), 'tex', a[3] * a[4] * per(a[2]) * Math.max(1, a[1])); });
  wrap('bindBuffer', (a) => bound.set(a[0], a[1])); wrap('bufferSubData', (a) => { const n = a[4] ? a[4] * a[2].BYTES_PER_ELEMENT : a[2]?.byteLength ?? 0; g.sent += n; g.sends++; if (w.__who && n > 20000) { const k = `${Math.round(n / 1024)} kB`; w.__who[k] = (w.__who[k] ?? 0) + 1; } }); wrap('bufferData', (a) => note(bound.get(a[0]), 'buf', typeof a[1] === 'number' ? a[1] : a[1]?.byteLength ?? 0)); wrap('deleteBuffer', (a) => note(a[0], 'buf', 0));
  const raf = window.requestAnimationFrame.bind(window); let before = 0, next = 0; const hz = (window as any).__hz, each = 1000 / (hz || 60), shown = (f: (t: number) => void): number => raf((t) => { if (hz && t < next - 0.3) { shown(f); return; } next = Math.max(next + each, t - each / 2); f(t); }); window.requestAnimationFrame = (f) => shown((t) => { const s = now(); if (before) g.took.push(t - before); before = t; f(t); g.cpu += now() - s; g.frames++; });
  const look = () => { const e = document.querySelector<HTMLButtonElement>('#enter'), v = document.querySelector<HTMLElement>('#world'); if (e && !e.disabled) marks.enter ??= now(); if (v && !v.hidden && marks.draw) marks.solid ??= now(); if (!marks.enter || !marks.solid) setTimeout(look, 15); }; look();
}
const [wide, high] = (process.env.SIZE ?? '1280x800').split('x').map(Number), dots = Number(process.env.DPR ?? (phone ? 2 : 1));
const size = phone ? { width: 844, height: 390 } : { width: wide, height: high };
async function open(o: { hour: number; at?: { x: number; y: number; dir: number }; view?: string }) {
  const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: size, deviceScaleFactor: dots, hasTouch: phone, isMobile: phone, permissions: ['microphone'] }), page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
  page.on('pageerror', (e) => console.log('   page error:', e.message)); page.on('console', (m) => { if (/error|warn/.test(m.type()) && !/swiftshader|ReadPixels|AudioContext/i.test(m.text())) console.log('   says:', m.text().slice(0, 200)); });
  await page.addInitScript(`window.__name = (f) => f; window.__hour = ${o.hour}; window.__hz = ${Number(process.env.HZ ?? 0)}; (${spy.toString()})();`);
  if (o.at) await page.addInitScript(([me, view]) => {
    localStorage.setItem('prolet', JSON.stringify({ name: 'Bench', look: [0, 0, 1, 1, 0, 1, 0], view, music: false, around: 0 }));
    if (!sessionStorage.getItem('been')) { sessionStorage.setItem('been', '1'); sessionStorage.setItem('prolet-resume', JSON.stringify({ at: Date.now(), me })); }
  }, [{ map: MAP, x: o.at.x, y: o.at.y, dir: o.at.dir, table: null, seat: null, drink: null, laptop: false, bank: false, wantMic: false, car: null, carSeat: null }, o.view ?? '3d'] as const);
  return { ctx, page, cdp };
}
const until = (page: Page, mark: string, timeout = 90_000) => page.waitForFunction((m) => (window as any).__marks[m], mark, { timeout, polling: 20 }).then((h) => h.jsonValue() as Promise<number>);

/** x and y from Prolet's corner; dir 0 looks to the south, 1 west, 2 east, 3 north. */
const SPOTS: [string, number, number, number][] = [['street', 14.5, -8, 0], ['bar', 12, 7, 1], ['park', -8, -40, 3], ['square', 5, -66, 3], ['quay', -12, -17, 1], ['row', 43, -55, 2], ['bank', -45, 8, 1]];
const spots = process.env.AT ? [['here', ...process.env.AT.split(',').map(Number)] as (typeof SPOTS)[number]] : SPOTS.filter(([n]) => !process.env.ONLY || process.env.ONLY.split(',').some((o) => n.includes(o)));
const part = (l: number[], k: number) => [...l].sort((p, q) => p - q)[Math.min(l.length - 1, Math.floor(l.length * k))] ?? 0, middle = (l: number[]) => part(l, 0.5);
const mb = (n: number) => (n / 1048576).toFixed(2), line = (...c: (string | number)[]) => console.log(c.map((x, i) => String(x)[i ? 'padStart' : 'padEnd'](i ? 11 : 26)).join(''));

/** Single moments that took longer than a tenth of a second: what ran there. */
function stops(profile: any) {
  const node = new Map<number, any>(profile.nodes.map((n: any) => [n.id, n])), up = new Map<number, number>(); for (const n of profile.nodes) for (const c of n.children ?? []) up.set(c, n.id);
  const path = (id: number) => { const l: string[] = []; for (let q: number | undefined = id; q; q = up.get(q)) { const f = node.get(q)!.callFrame; l.push(`${f.functionName || '?'}:${f.lineNumber + 1}`); } return l.slice(0, 9).join(' < '); };
  let t = 0, from = 0, own = new Map<number, number>(); const end = () => { if (t - from > 100) { console.log(`stood still for ${(t - from).toFixed(0)} ms at ${(from / 1000).toFixed(1)} s`); for (const [id, ms] of [...own].sort((a, b) => b[1] - a[1]).slice(0, 5)) console.log(`   ${ms.toFixed(0).padStart(5)} ${path(id)}`); } own = new Map(); };
  profile.samples!.forEach((id: number, i: number) => { const d = profile.timeDeltas![i] / 1000; t += d; if (/^\((idle|program)\)$/.test(node.get(id)!.callFrame.functionName) && d < 50) { end(); from = t; } else own.set(id, (own.get(id) ?? 0) + d); }); end();
}
/** Where the time of the main thread went; per: pictures it is shared between. */
function tell(profile: any, per = 1) {
  const byId = new Map<number, any>(profile.nodes.map((n: any) => [n.id, n])), up = new Map<number, number>(), self = new Map<number, number>(); for (const n of profile.nodes) for (const c of n.children ?? []) up.set(c, n.id);
  profile.samples!.forEach((id: number, i: number) => self.set(id, (self.get(id) ?? 0) + profile.timeDeltas![i] / 1000));
  const own = new Map<string, number>(), all = new Map<string, number>(), name = (id: number) => { const f = byId.get(id)!.callFrame; return `${f.functionName || '(anonymous)'} ${f.url.split('/').pop()}:${f.lineNumber + 1}`; };
  for (const [id, ms] of self) { own.set(name(id), (own.get(name(id)) ?? 0) + ms); const seen = new Set<string>(); for (let q: number | undefined = id; q; q = up.get(q)) { const k = name(q); if (!seen.has(k)) { seen.add(k); all.set(k, (all.get(k) ?? 0) + ms); } } }
  for (const [title, m] of [['by itself', own], ['with what it calls', all]] as const) { console.log(title); for (const [k, ms] of [...m].sort((a, b) => b[1] - a[1]).slice(0, 45)) console.log((ms / per).toFixed(per > 1 ? 2 : 0).padStart(7), k); }
}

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
  line('', 'calls', 'triangles', 'fps', 'JS ms', 'textures', 'GPU tex MB', 'GPU buf MB', 'JS heap MB', 'programs', 'GPU ms', 'slow 5% ms', 'drawn');
  for (const [name, x, y, dir] of spots) for (const hour of (process.env.HOURS ?? '12,23').split(',').map(Number)) {
    const { ctx, page, cdp } = await open({ hour, at: { x: OX + x, y: OY + y, dir } });
    await page.goto(url); await until(page, 'solid'); await page.waitForTimeout(Number(process.env.WAIT ?? 6000));
    const a = await page.evaluate(() => ({ ...(window as any).__gl, t: performance.now() })); await page.waitForTimeout(4000); const b = await page.evaluate(() => ({ ...(window as any).__gl, t: performance.now() })), n = b.frames - a.frames || 1;
    await page.evaluate(() => (window as any).gc?.()); const heap = await cdp.send('Runtime.getHeapUsage');
    line(`${name} ${hour}h`, Math.round((b.calls - a.calls) / n), Math.round((b.tris - a.tris) / n), (n / ((b.t - a.t) / 1000)).toFixed(1), ((b.cpu - a.cpu) / n).toFixed(2), b.texes, mb(b.tex), mb(b.buf), mb(heap.usedSize), b.programs, middle(b.gpu.slice(a.gpu.length)).toFixed(1), part(b.took.slice(a.took.length), 0.95).toFixed(1), b.drawn);
    await ctx.close();
  }
} else if (what === 'cost') for (const [spot, x, y, dir] of spots) for (const hour of (process.env.HOURS ?? '12').split(',').map(Number)) {
  const { ctx, page } = await open({ hour, at: { x: OX + x, y: OY + y, dir } }); await page.goto(url); await until(page, 'solid'); await page.waitForTimeout(Number(process.env.WAIT ?? 9000)); console.log(`-- ${spot} ${hour}h`);
  const ms = async (on: string, off: string) => page.evaluate(([on, off, base]) => {
    // Drawn one after another without waiting for the screen, so that the card works at its full clock
    const v = (window as any).__bench, keep: any = {}, gl = v.renderer.getContext(), dot = new Uint8Array(4), wait = () => { v.renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); };
    v.pacer.step = () => {}; v.pacer.quality = 1; v.q.pixels = base; new Function('v', 'k', on)(v, keep); v.wide = [0, 0]; v.size(innerWidth, innerHeight);
    const go = (n: number) => { const t0 = performance.now(); for (let i = 0; i < n; i++) { v.renderer.shadowMap.needsUpdate = true; v.shoot(); } const t1 = performance.now(); wait(); return [(performance.now() - t0) / n, (t1 - t0) / n]; };
    v.shoot(); wait(); for (const t = performance.now(); performance.now() - t < 700; ) go(5); /* until the card runs at its full clock */ const a = go(40), g = (window as any).__gl, c0 = g.calls, t0 = g.tris, p0 = g.programs; v.shoot(); const out = [...a, v.eyes?.width, v.eyes?.height, g.calls - c0, g.tris - t0, p0]; wait(); new Function('v', 'k', off)(v, keep); return out;
  }, [on, off, Number(process.env.PX ?? 2.8e6)] as const);
  const hide = (path: string) => [`k.o = ${path}; k.o.visible = false`, 'k.o.visible = true'], px = (n: number) => `v.q.pixels = ${n}; v.wide = [0, 0];`;
  const base = Number(process.env.PX ?? 2.8e6), tests: [string, string, string][] = [
    ['as set by PX', px(base), ''], ['all 8 Mpx', px(9e6), px(base)], ['2.8 Mpx', px(2.8e6), px(base)], ['0.1 Mpx: the processor alone', px(1e5), px(base)],
    ['no extras (rich off)', 'Object.defineProperty(v.eyes, "rich", { get: () => false, set() {}, configurable: true })', 'delete v.eyes.rich; v.eyes.rich = true'],
    ['one sample, not four', 'v.eyes.town.samples = 0; v.eyes.town.dispose()', 'v.eyes.town.samples = 4; v.eyes.town.dispose()'],
    ['no shadows drawn', 'k.r = v.renderer.shadowMap.render; v.renderer.shadowMap.render = () => {}', 'v.renderer.shadowMap.render = k.r'],
    ['no lamps', 'k.l = v.lamps.map((l) => l.visible); v.lamps.forEach((l) => (l.visible = false))', 'v.lamps.forEach((l) => (l.visible = true))'],
    ['lamps there but dark', 'k.i = v.lamps.map((l) => l.intensity); v.lamps.forEach((l) => (l.intensity = 0)); v.lampsAt.y = 0; k.s = v.light; v.light = () => {}; ', 'v.lamps.forEach((l, i) => (l.intensity = k.i[i])); delete v.light'],
    ['two samples, not four', 'v.eyes.town.samples = 2; v.eyes.town.dispose()', 'v.eyes.town.samples = 4; v.eyes.town.dispose()'],
    ['small colours (11 bits)', 'k.t = v.eyes.town.texture.type; k.f = v.eyes.town.texture.format; v.eyes.town.texture.type = 35899; v.eyes.town.texture.format = 1022; v.eyes.town.dispose()', 'v.eyes.town.texture.type = k.t; v.eyes.town.texture.format = k.f; v.eyes.town.dispose()'],
    ['no reflections of the sky', 'k.e = v.scene.environmentIntensity; k.n = v.scene.environment; v.scene.environment = null', 'v.scene.environment = k.n'],
    ['shadows kept, not drawn anew', 'k.d = Object.getOwnPropertyDescriptor(v.renderer.shadowMap, "needsUpdate"); Object.defineProperty(v.renderer.shadowMap, "needsUpdate", { get: () => false, set() {}, configurable: true })', 'Object.defineProperty(v.renderer.shadowMap, "needsUpdate", k.d)'],
    ['only corners darker left out', 'k.f = v.eyes.run; v.eyes.run = function (m, t) { if (m !== this.occlude && m !== this.smooth) k.f.call(this, m, t); }', 'delete v.eyes.run'],
    ['only sun in the air left out', 'k.m = v.eyes.haze.much.value; v.eyes.haze.much.value = 0', 'v.eyes.haze.much.value = k.m'],
    ['page drawn with half the pixels', 'k.z = v.q.dpr; v.q.dpr = 0.9', 'v.q.dpr = k.z'],
    ['only the town, no shadows, no extras', 'k.r = v.renderer.shadowMap.render; v.renderer.shadowMap.render = () => {}; Object.defineProperty(v.eyes, "rich", { get: () => false, set() {}, configurable: true })', 'v.renderer.shadowMap.render = k.r; delete v.eyes.rich; v.eyes.rich = true'],
    ['nothing but the last step', 'k.g = v.scene.children.map((o) => o.visible); v.scene.children.forEach((o) => (o.visible = false))', 'v.scene.children.forEach((o, i) => (o.visible = k.g[i]))'],
    ['no probe', 'k.p = v.probe.tend; v.probe.tend = () => {}', 'delete v.probe.tend'],
    ['without trees', ...hide('v.trees_')] as any, ['without ground', ...hide('v.bottom')] as any, ['without town', ...hide('v.lasting[0]')] as any, ['without street', ...hide('v.lasting[1]')] as any, ['without bar', ...hide('v.lasting[2]')] as any, ['without park', ...hide('v.lasting[4]')] as any, ['without south', ...hide('v.south.group')] as any,
    ['without people', 'k.a = v.scene.children.filter((o) => [...v.people.values()].some((p) => p.root === o)); k.t = setInterval(() => {}, 1e6); k.u = v.people; for (const p of v.people.values()) p.root.scale.setScalar(0.0001)', 'for (const p of v.people.values()) p.root.scale.setScalar(1)'],
    ['plain grey for everything', 'const M = v.scene.children.find((o) => o.isMesh)?.material?.constructor; k.was = v.scene.overrideMaterial; v.scene.overrideMaterial = v.eyes.occlude.clone(); v.scene.overrideMaterial.vertexShader = "void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }"; v.scene.overrideMaterial.fragmentShader = "void main(){ gl_FragColor = vec4(.4,.4,.4,1.); }"; v.scene.overrideMaterial.depthTest = v.scene.overrideMaterial.depthWrite = true', 'v.scene.overrideMaterial = null'],
  ];
  // Three rounds, and the best of each counts: whatever else the computer does in between only makes it slower
  const chosen = tests.filter(([n]) => !process.env.TEST || process.env.TEST.split(',').some((t) => n.includes(t))), best = new Map<string, number[]>();
  for (let round = 0; round < 3; round++) for (const [name, on, off] of chosen) { const r = await ms(on, off).catch((e) => { console.log(name, 'failed:', String(e).slice(0, 160)); return null; }), b = best.get(name); if (r) best.set(name, b ? [Math.min(b[0], r[0]), Math.min(b[1], r[1]), ...r.slice(2)] : r); }
  for (const [name, [t, cpu, w, h, calls, tris, programs]] of best) console.log(name.padEnd(34), t.toFixed(2).padStart(8), 'ms', 'of that JS', cpu.toFixed(2).padStart(6), String(calls).padStart(5), 'calls', (tris / 1e6).toFixed(2), 'M', String(programs).padStart(4), 'programs', `${w}x${h}`.padStart(12));
  await ctx.close();
} else if (what === 'resize') for (const [spot, x, y, dir] of spots) {
  const { ctx, page } = await open({ hour: 12, at: { x: OX + x, y: OY + y, dir } }); await page.goto(url); await until(page, 'solid'); await page.waitForTimeout(Number(process.env.WAIT ?? 9000)); console.log(`-- ${spot}: the picture that follows another size`);
  const rows = await page.evaluate(async () => { const v = (window as any).__bench, gl = v.renderer.getContext(), dot = new Uint8Array(4), out: string[] = [], one = () => { const t = performance.now(); v.shoot(); v.renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); return performance.now() - t; };
    v.pacer.step = () => {}; for (const q of [0.6, 0.64, 0.69, 0.74, 0.79, 0.85, 0.91, 0.97, 1, 0.88, 0.77, 1, 0.6]) { v.pacer.quality = q; v.wide = [0, 0]; const t = performance.now(); v.size(innerWidth, innerHeight); const made = performance.now() - t, first = one(), second = one(), third = one(); out.push(`${q.toFixed(2)} ${v.eyes.width}x${v.eyes.height}: set ${made.toFixed(0)} ms, pictures ${first.toFixed(0)}, ${second.toFixed(0)}, ${third.toFixed(0)} ms`); await new Promise((ok) => setTimeout(ok, 700)); } return out; });
  for (const r of rows) console.log('  ', r); await ctx.close();
} else if (what === 'parts') for (const [spot, x, y, dir] of spots) {
  const { ctx, page } = await open({ hour: 12, at: { x: OX + x, y: OY + y, dir } }); await page.goto(url); await until(page, 'solid'); await page.waitForTimeout(Number(process.env.WAIT ?? 9000)); console.log(`-- ${spot}`);
  const rows = await page.evaluate(() => {
    const v = (window as any).__bench, r = v.renderer, out: any[] = [], tally = new Map<any, any>(), owner = new Map<any, string>(), name = (o: any, i: number) => o.name || Object.entries(v).find(([, q]: any) => q === o || q?.group === o || q?.root === o)?.[0] || `${o.type} ${i}`;
    v.scene.children.forEach((c: any, i: number) => { const n = name(c, i), t = { n, all: 0, shown: 0, auto: 0, calls: 0, tris: 0 }; tally.set(n, t); c.traverse((o: any) => { owner.set(o, n); t.all++; if (o.matrixAutoUpdate) t.auto++; }); c.traverseVisible(() => t.shown++); });
    const draw = r.renderBufferDirect; r.renderBufferDirect = (c: any, s: any, g: any, m: any, o: any, gr: any) => { const t = tally.get(owner.get(o)); if (t) { t.calls++; t.tris += (g.index?.count ?? g.attributes.position?.count ?? 0) / 3 * (o.isInstancedMesh ? o.count : 1); } return draw.call(r, c, s, g, m, o, gr); };
    v.shoot(); r.renderBufferDirect = draw; out.push(...tally.values());
    // The pieces of the new town that are drawn: whose they are, with which material, how far away
    { const box = v.south.group, groups: Record<string, number[]> = {}, mats: Record<string, Set<any>> = {}; r.renderBufferDirect = (c: any, s: any, g: any, m: any, o: any, gr: any) => { if (owner.get(o) === 'south') { let p = o; const path: string[] = []; while (p && p !== box) { path.unshift(p.name || p.type + (p.parent ? p.parent.children.indexOf(p) : '')); p = p.parent; } const k = path[0] + (path.length > 2 ? '/' + path[1] : ''), b = (g.boundingSphere ?? (g.computeBoundingSphere(), g.boundingSphere)), q = b.center.clone().applyMatrix4(o.matrixWorld), d = Math.round(q.distanceTo(v.camera.position)), e = (groups[k] ??= [0, 0, 1e9, 0]); e[0]++; e[1] += (g.index?.count ?? g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); e[2] = Math.min(e[2], d); e[3] = Math.max(e[3], d); (mats[k] ??= new Set()).add(m.uuid); } return draw.call(r, c, s, g, m, o, gr); }; v.shoot(); r.renderBufferDirect = draw;
      const shared = new Map<string, number>(); for (const l of Object.values(mats)) for (const m of l) shared.set(m, (shared.get(m) ?? 0) + 1);
      out.push({ n: 'new town: ' + Object.entries(groups).sort((a, b) => b[1][0] - a[1][0]).slice(0, 45).map(([k, [n, t, near, far]]) => `${k} ${n} calls ${Math.round(t)} tris ${near}-${far} m`).join('; ') + `\n   ${shared.size} materials, ${[...shared.values()].filter((n) => n > 1).length} of them in several parts`, calls: -2 }); }
    // Every command of one picture while the eye moves a little; the settings by name, as each program gets its own
    const gl = r.getContext(), all: Record<string, number> = {}, names: Record<string, number> = {}, old: [string, any][] = [], where = new Map<any, string>(), P = Object.getPrototypeOf(gl); for (const k of Object.getOwnPropertyNames(P)) { const d = Object.getOwnPropertyDescriptor(P, k); if (typeof d?.value !== 'function') continue; old.push([k, d.value]); P[k] = function (...a: any[]) { all[k] = (all[k] ?? 0) + 1; if (/^uniform/.test(k) && a[0]) { const n = where.get(a[0]) ?? '?'; names[n] = (names[n] ?? 0) + 1; } return d.value.apply(this, a); }; }
    for (const p of r.info.programs) { const u = p.getUniforms(), walk = (l: any[], pre: string) => { for (const q of l) { if (q.addr) where.set(q.addr, pre + String(q.id).replace(/^\d+$/, '#')); if (q.seq) walk(q.seq, pre + String(q.id).replace(/^\d+$/, '#') + '.'); } }; walk(u.seq, ''); }
    v.camera.position.x += 0.01; v.camera.updateMatrixWorld(); v.shoot(); for (const [k, f] of old) P[k] = f; const top = (o: Record<string, number>) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 26).map(([k, n]) => `${n} ${k}`).join(', ');
    out.push({ n: `commands: ${Object.values(all).reduce((a, b) => a + b, 0)}: ${top(all)}\n   settings: ${top(names)}`, calls: -2 });
    // How large are the things that are drawn, seen from here? In thousandths of the height of the picture
    const eye = v.camera.position, bins: Record<string, number[]> = {}, seen = new Set<any>(); r.renderBufferDirect = (c: any, s: any, g: any, m: any, o: any, gr: any) => {
      if (!o.isSkinnedMesh && g.boundingSphere && !seen.has(o)) { seen.add(o); const b = o.isInstancedMesh ? o.boundingSphere ?? g.boundingSphere : g.boundingSphere, q = b.center.clone().applyMatrix4(o.matrixWorld), R = b.radius * o.matrixWorld.getMaxScaleOnAxis(), d = q.distanceTo(eye), k = R / Math.max(1, d - R) * 1000, key = `${owner.get(o) === 'south' ? 'new ' : 'old '}${k < 5 ? 'a <5' : k < 10 ? 'b <10' : k < 20 ? 'c <20' : k < 40 ? 'd <40' : k < 100 ? 'e <100' : 'f large'}`; (bins[key] ??= [0, 0, 0]); bins[key][0]++; bins[key][1] += (g.index?.count ?? 0) / 3 * (o.isInstancedMesh ? o.count : 1); bins[key][2] = Math.max(bins[key][2], d); }
      return draw.call(r, c, s, g, m, o, gr); }; v.shoot(); r.renderBufferDirect = draw; for (const k of Object.keys(bins).sort()) out.push({ n: k, all: bins[k][0], shown: 0, auto: 0, calls: -1, tris: bins[k][1], far: bins[k][2] }); return out;
  });
  line('', 'objects', 'shown', 'moving', 'calls', 'triangles'); for (const t of rows.filter((q: any) => q.calls >= 0).sort((a: any, b: any) => b.calls - a.calls || b.shown - a.shown).slice(0, 28)) line(t.n.slice(0, 24), t.all, t.shown, t.auto, t.calls, Math.round(t.tris)); for (const t of rows.filter((q: any) => q.calls === -2)) console.log(t.n); for (const t of rows.filter((q: any) => q.calls === -1)) line(`size ${t.n}`, t.all, Math.round(t.far) + ' m', '', '', Math.round(t.tris));
  await ctx.close();
} else if (what === 'walk') for (const [spot, x, y, dir] of spots) for (const hour of (process.env.HOURS ?? '12').split(',').map(Number)) {
  const { ctx, page, cdp } = await open({ hour, at: { x: OX + x, y: OY + y, dir } }); await page.goto(url); await until(page, 'solid'); await page.waitForTimeout(Number(process.env.WAIT ?? 9000));
  const still = Number(process.env.STILL ?? 0), secs = Number(process.env.SECS ?? 15), prof = process.env.PROFILE; if (prof) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 250 }); await cdp.send('Profiler.start'); }
  const a = await page.evaluate(() => { const g = (window as any).__gl, v = (window as any).__bench; g.sizes = []; (window as any).__from = performance.now(); g.shots = []; if (v) { const shoot = v.shoot; v.shoot = function () { g.shots.push(performance.now()); return shoot.call(this); }; } setInterval(() => { const v = (window as any).__bench; g.sizes.push(v ? `${v.eyes?.width}x${v.eyes?.height}${v.pacer.full === false ? '-' : ''}` : g.drawn); }, 1000); (window as any).__who = {}; return { took: g.took.length, cpu: g.cpu, frames: g.frames, programs: g.programs, sent: g.sent, sends: g.sends }; });
  if (!still) { await page.keyboard.down('ShiftLeft'); for (let i = 0; i < secs; i++) { const k = ['KeyW', 'KeyW', 'KeyW', 'KeyA', 'KeyW', 'KeyW', 'KeyD'][i % 7]; await page.keyboard.down(k); await page.waitForTimeout(1000); await page.keyboard.up(k); } } else await page.waitForTimeout(secs * 1000);
  const b = await page.evaluate(() => { const g = (window as any).__gl, f = (window as any).__from; return { took: g.took, cpu: g.cpu, frames: g.frames, programs: g.programs, sizes: g.sizes, shots: g.shots, sent: g.sent, sends: g.sends, who: (window as any).__who, long: (window as any).__long.filter(([t]: number[]) => t > f).map(([, d]: number[]) => Math.round(d)) }; }), took = b.shots.length ? b.shots.slice(1).map((t: number, i: number) => t - b.shots[i]) : b.took.slice(a.took);
  console.log(`-- ${spot} ${hour}h: ${(took.length / secs).toFixed(0)} pictures a second, usually ${part(took, 0.5).toFixed(1)} ms, one in twenty ${part(took, 0.95).toFixed(1)} ms, JS ${((b.cpu - a.cpu) / (b.shots.length || b.frames - a.frames)).toFixed(1)} ms, over 25 ms: ${took.filter((t: number) => t > 25).length}, over 50 ms: ${took.filter((t: number) => t > 50).length}, worst ${Math.max(...took).toFixed(0)} ms, new programs ${b.programs - a.programs}\n   long tasks: ${b.long.join(' ')}\n   sent to the card for each picture: ${mb((b.sent - a.sent) / (b.shots.length || 1))} MB in ${((b.sends - a.sends) / (b.shots.length || 1)).toFixed(0)} pieces; the large ones: ${Object.entries(b.who as Record<string, number>).sort((p, q) => parseInt(q[0]) * q[1] - parseInt(p[0]) * p[1]).slice(0, 12).map(([k, n]) => `${n}x ${k}`).join(', ')}\n   drawn: ${b.sizes.join(' ')}`);
  if (prof) { const { profile } = await cdp.send('Profiler.stop'); if (prof === '1') tell(profile, b.frames - a.frames); stops(profile); }
  await ctx.close();
} else if (what === 'why') {
  const { page, cdp } = await open({ hour: 12 }); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start');
  await page.goto(url, { waitUntil: 'commit' }); await until(page, process.env.MARK ?? 'solid'); await page.waitForTimeout(Number(process.env.MORE ?? 300)); const { profile } = await cdp.send('Profiler.stop');
  tell(profile);
  // Where it waited: what ran before and after each gap
  { const node = new Map(profile.nodes.map((n) => [n.id, n])), up = new Map<number, number>(); for (const n of profile.nodes) for (const c of n.children ?? []) up.set(c, n.id); const path = (id: number) => { const l: string[] = []; for (let q: number | undefined = id; q; q = up.get(q)) l.push(node.get(q)!.callFrame.functionName || '?'); return l.slice(0, -1).slice(-4).reverse().join(' < '); };
    let t = 0, from = -1, last = 0; const S = profile.samples!; S.forEach((id, i) => { t += profile.timeDeltas![i] / 1000; const idle = node.get(id)!.callFrame.functionName === '(idle)'; if (idle && from < 0) from = t; if (!idle) { if (from >= 0 && t - from > 40) console.log(`waited ${(t - from).toFixed(0).padStart(5)} ms at ${from.toFixed(0).padStart(5)}: after ${path(last)}  |  before ${path(id)}`); from = -1; last = id; } }); }
} else {
  mkdirSync(folder, { recursive: true });
  for (const view of ['3d', 'map']) for (const hour of [12, 23]) for (const [name, x, y, dir] of spots) {
    const { ctx, page } = await open({ hour, view, at: { x: OX + x, y: OY + y, dir } });
    await page.goto(url); if (view === '3d') await until(page, 'solid'); await page.waitForTimeout(view === '3d' ? 5000 : 3500);
    // HIGH=90 looks over the town from that many metres, for what is far away
    if (process.env.HIGH && view === '3d') { await page.evaluate((h) => { const v = (window as any).__bench, place = v.place; v.place = function (...a: any[]) { place.apply(this, a); const c = this.camera, l = this.look, x = l.x, z = l.z; c.position.set(x, h, z); c.lookAt(x + 300, 0, z + 120); c.updateMatrixWorld(); }; }, Number(process.env.HIGH)); await page.waitForTimeout(2500); }
    await page.addStyleTag({ content: '#toast, #place, #log { visibility: hidden }' });
    writeFileSync(`${folder}/${view}-${hour}-${name}.png`, await page.screenshot({ timeout: 60_000 })); await ctx.close();
  }
  console.log(`pictures in ${folder}`);
}
await browser.close(); process.exit(0);
