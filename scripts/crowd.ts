/** Many people at once: npx tsx scripts/crowd.ts <url> [people] [seconds] [talkers]. They walk around in front of the bar, chat and sit; prints how late steps arrive. */
import { packAll } from '../shared/audio.js';
import { MAP } from '../shared/protocol.js';
import WebSocket from 'ws';
import { OX, OY } from '../shared/world.js';
const [base, n = '95', secs = '20', talkers = '0'] = process.argv.slice(2), N = Number(n), run = Date.now().toString(36), late: number[] = [];
let heard = 0, voice = 0, got = 0, bytes = 0, welcomed = 0, closed = 0; const t0 = Date.now(); let lastIn = 0;
const sent = new Map<string, number>(); // x coordinate as a stamp -> when it was sent
const people = Array.from({ length: N }, (_, i) => {
  const ws = new WebSocket(`${base.replace('http', 'ws')}/api/ws`, { origin: base }), p = { ws, id: '', sit: i % 5 === 0, on: false };
  ws.on('open', () => ws.send(JSON.stringify({ t: 'hello', map: MAP, v: 2, key: `crowd-${i}-${run}-0000000`, name: `Guest ${i}`, look: [i % 5, i % 8, i % 7, i % 9, i % 5, i % 2, i % 3 ? 0 : 1], x: OX + (i % 20) - 4, y: OY - 9.5 + (i % 5) * 0.8, dir: 0, table: null, seat: null, mic: false })));
  ws.on('message', (d, binary) => {
    if (binary) { heard++; voice += (d as Buffer).length; return; }
    const s = String(d); got++; bytes += s.length; const m = JSON.parse(s);
    if (m.t === 'welcome') { p.id = m.id; welcomed++; lastIn = Date.now() - t0; if (p.sit) ws.send(JSON.stringify({ t: 'sit', table: Math.floor(i / 5) % 9, mic: false })); }
    if (m.t === 'moves' && i % 10 === 1) for (const st of m.m) { const at = sent.get(`${st[0]}${st[1]}`); if (at) late.push(performance.now() - at); }
  });
  ws.on('close', () => closed++); ws.on('error', (e) => console.log(e.message));
  return p;
});
let k = 0;
const timer = setInterval(() => { k++; people.forEach((p, i) => { if (p.sit || !p.id || p.ws.readyState !== 1) return; const a = k / 14 + i, x = Math.round((OX + (i % 20) - 4 + Math.cos(a) * 2) * 100) / 100; sent.set(`${p.id}${x}`, performance.now()); p.ws.send(JSON.stringify({ t: 'move', x, y: OY - 9.5 + (i % 5) * 0.8 + Math.sin(a) * 0.8, d: 0, m: true })); }); }, 95);
// Every 60 ms a piece of voice for everybody
const loud = packAll([], new Uint8Array(960).map((_, i) => (i % 2 ? 200 : 56))), speak = people.filter((p) => !p.sit).slice(0, Number(talkers));
const talk = setInterval(() => { for (const p of speak) if (p.id && p.ws.readyState === 1) { if (!p.on) { p.on = true; p.ws.send('{"t":"mic","on":true}'); } p.ws.send(loud); } }, 60);
await new Promise((r) => setTimeout(r, Number(secs) * 1000));
clearInterval(timer); clearInterval(talk); late.sort((a, b) => a - b);
const q = (f: number) => Math.round(late[Math.floor(late.length * f)] ?? -1);
console.log(`${welcomed}/${N} in after ${lastIn} ms | step delay ms: half ${q(0.5)}, 95% ${q(0.95)}, worst ${q(0.999)} | per person ${(got / N / Number(secs)).toFixed(1)} messages/s, ${(bytes / N / Number(secs) / 1024).toFixed(1)} KB/s | dropped ${closed}`);
if (heard) console.log(`voices at once per listener ${(heard / N / Number(secs) / (1000 / 60)).toFixed(1)}, ${(voice / N / Number(secs) / 1024).toFixed(1)} KB/s each`);
for (const p of people) { if (p.ws.readyState === 1) p.ws.send('{"t":"bye"}'); p.ws.close(); }
setTimeout(() => process.exit(0), 300);
