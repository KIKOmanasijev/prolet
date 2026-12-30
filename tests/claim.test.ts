import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';

const dir = mkdtempSync(join(tmpdir(), 'claim-')), hub = join(dir, 'hub.git'), script = resolve('scripts/claim.mjs');
const git = (cwd: string, ...a: string[]) => execFileSync('git', a, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
const claim = (who: string, ...a: string[]) => new Promise<{ code: number | null; out: string }>((ok) => {
  const p = spawn(process.execPath, [script, ...a], { cwd: join(dir, who) }); let out = '';
  p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; }); p.on('close', (code) => ok({ code, out }));
});
const id = (s: string) => /\[(\w+)\]/.exec(s)![1];

beforeAll(() => {
  git(dir, 'init', '-q', '--bare', '-b', 'main', hub);
  for (const who of ['ana', 'bojan']) { git(dir, 'clone', '-q', hub, who); git(join(dir, who), 'config', 'user.name', who); git(join(dir, who), 'config', 'user.email', 'test@example.invalid'); }
  const ana = join(dir, 'ana');
  git(ana, 'checkout', '-q', '-B', 'main'); writeFileSync(join(ana, 'package.json'), '{"version":"1.20.0"}');
  git(ana, 'add', '.'); git(ana, '-c', 'commit.gpgsign=false', 'commit', '-qm', 'x'); git(ana, 'push', '-q', 'origin', 'main'); git(join(dir, 'bojan'), 'pull', '-q', 'origin', 'main');
}, 20000);
afterAll(() => rmSync(dir, { recursive: true, force: true }));

it('gives two people who claim at once a number each, flags the same files and leaves the working copy alone', async () => {
  const ana = join(dir, 'ana'); writeFileSync(join(ana, 'package.json'), '{"version":"1.20.0"} '); writeFileSync(join(ana, 'new.txt'), 'x'); git(ana, 'add', 'new.txt');
  const before = [git(ana, 'status', '--porcelain'), git(ana, 'rev-parse', 'HEAD')];
  const [a, b] = await Promise.all([claim('ana', 'start', 'money | levels', 'src/bag.ts'), claim('bojan', 'start', 'the river, me@example.com', 'src/three/')]);
  expect([a, b].map((r) => /version (\S+)\. /.exec(r.out)?.[1]).sort()).toEqual(['1.21.0', '1.22.0']);
  const lock = git(hub, 'show', 'claims:LOCK.md'); expect(lock).toContain('money levels'); expect(lock).not.toContain('@');
  expect([git(ana, 'status', '--porcelain'), git(ana, 'rev-parse', 'HEAD')]).toEqual(before); expect(readFileSync(join(ana, 'package.json'), 'utf8')).toMatch(/ $/);

  const again = await claim('bojan', 'start', 'bags', 'src'); expect(again.code).toBe(2); expect(again.out).toMatch(/ana: "money levels", started just now/);
  expect((await claim('bojan', 'done', id(a.out))).code).toBe(1); // not his
  await Promise.all([claim('ana', 'done', id(a.out)), claim('bojan', 'done')]);
  expect((await claim('ana', 'show')).out).toContain('Nobody');
}, 20000);
