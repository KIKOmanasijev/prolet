import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { createApp } from '../server/app.js';
import { Stats } from '../server/stats.js';
import { lines, own, way } from '../src/stats.js';

const noon = Date.parse('2026-12-30T11:00:00Z'), DAY = 86_400_000;
test('counts per day in Kočani time, and survives a restart', () => {
  const dir = mkdtempSync(join(tmpdir(), 'prolet-')), file = join(dir, 'stats.json'); let now = noon;
  try {
    const s = new Stats(file, () => now); s.add('visits'); s.add('visits'); s.drink(2); s.drink(2); s.drink(0); s.crowd(4); s.crowd(3); s.add('walked', 1234.5);
    now = noon + 12.5 * 3600_000; s.add('visits'); // half past midnight in Kočani
    s.save();
    const t = new Stats(file, () => now).read(1, 1);
    expect(t).toMatchObject({ here: 1, visits: 3, today: 1, most: 4, mostOn: '2026-12-30', drinks: 3, favourite: 2, walked: 1235, since: '2026-12-30' }); expect(t.week.slice(-2)).toEqual([2, 1]);
    expect(JSON.stringify(JSON.parse(readFileSync(file, 'utf8')))).not.toMatch(/name|key/);
    for (let i = 0; i < 40; i++) { now += DAY; s.add('visits'); } s.save(); expect(Object.keys(JSON.parse(readFileSync(file, 'utf8')).days)).toHaveLength(14);
    writeFileSync(file, '{"visits":"many","days":[1],"drinks":null}'); expect(new Stats(file, () => now).read(0, 0)).toMatchObject({ visits: 0, today: 0, drinks: 0, favourite: null });
    writeFileSync(file, 'broken'); expect(new Stats(file).read(0, 0).visits).toBe(0);
  } finally { rmSync(dir, { recursive: true }); }
});
test('the start page can ask for them, without names', async () => {
  const app = createApp(); await new Promise<void>((ok) => app.server.listen(0, '127.0.0.1', ok));
  try {
    const { port } = app.server.address() as { port: number }, r = await fetch(`http://127.0.0.1:${port}/api/stats?x`);
    expect(await r.json()).toMatchObject({ here: 0, visits: 0, week: [0, 0, 0, 0, 0, 0, 0] });
    expect(await (await fetch(`http://127.0.0.1:${port}/`)).json()).toEqual({ ok: true, here: 0 });
  } finally { app.close(); }
});
test('reads well', () => {
  expect([way(4), way(642), way(3400), way(128_400)]).toEqual(['0 м', '640 м', '3.4 км', '128 км']);
  expect(own({ visits: 0, walked: 0, driven: 0, drinks: 0 })).toBe(''); expect(own({ visits: 1, walked: 1520, driven: 0, drinks: 2 })).toBe('Ти досега: 1 посета, 2 пијалаци, 1.5 км пешачење');
  expect(lines(new Stats().read(0, 0)).map((l) => l.join(' '))).toContain('0 посети денес');
});
