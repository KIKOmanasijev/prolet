#!/usr/bin/env node
/**
 * Who works on what, so that two people never build the same thing or release the same version number.
 *   node scripts/claim.mjs                                      show all claims
 *   node scripts/claim.mjs start "money and levels" src/bag.ts shared/   claim it, and the next free version number
 *   node scripts/claim.mjs renew <id>                           still on it; a new number if main has passed the old one
 *   node scripts/claim.mjs done <id>                            finished or given up
 * The claims are LOCK.md on the branch `claims`, which never deploys. Only git plumbing is used: files, index and branch stay as they are.
 * Plain node on purpose, tsx would take longer to start than the rest takes to run.
 */
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const STALE = 6 * 3600e3, FORGET = 3 * 24 * 3600e3, BRANCH = 'refs/heads/claims', LAST = 'refs/claims/last';
const USAGE = `node scripts/claim.mjs [show]
node scripts/claim.mjs start "<topic>" [file or folder ...] [--patch | --no-version] [--anyway]
node scripts/claim.mjs renew [id]
node scripts/claim.mjs done [id] [--theirs]`;
const say = (s) => process.stdout.write(`${s}\n`);
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
class Stop extends Error { constructor(text, code = 1) { super(text); this.code = code; } }

const args = process.argv.slice(2), flags = new Set(args.filter((a) => a.startsWith('--'))), words = args.filter((a) => !a.startsWith('--'));
const hook = flags.has('--hook'), READ = hook ? 2500 : 4000, PUSH = 12000;

/** Never asks for a password, never waits longer than `ms`: ssh and https helpers are stopped together with git. */
function git(argv, { input = '', ms = 5000, env = {} } = {}) {
  return new Promise((ok) => {
    const group = process.platform !== 'win32';
    const p = spawn('git', argv, { detached: group, windowsHide: true, env: { ...process.env, LC_ALL: 'C', GIT_TERMINAL_PROMPT: '0', ...env } });
    let out = '', err = '';
    const end = (code) => { clearTimeout(timer); ok({ code, out: out.trim(), err: err.trim() }); };
    const timer = setTimeout(() => { try { if (group) process.kill(-p.pid, 'SIGKILL'); else p.kill(); } catch { /* already gone */ } err = `timeout\n${err}`; end(-1); }, ms);
    p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { err += d; });
    p.on('error', (e) => { err = e.message; end(-1); }); p.on('close', end);
    p.stdin.on('error', () => {}); p.stdin.end(input);
  });
}

// ---- the file ----
/** One line of plain text that cannot break the table; mail addresses do not belong in a public file. */
const clean = (s, max) => String(s).replace(/[\p{C}\s|`<>]+/gu, ' ').replace(/\S+@\S+\.\S+/g, '(address removed)').trim().slice(0, max).trim();
const parse = (text) => text.split('\n').flatMap((line) => {
  const c = line.split('|').slice(1, -1).map((x) => clean(x, 300));
  if (c.length !== 7 || !/^[0-9a-f]{4,}$/.test(c[0]) || isNaN(Date.parse(c[5])) || isNaN(Date.parse(c[6]))) return [];
  return [{ id: c[0], who: c[1], topic: c[2], areas: c[3].split(', ').filter((a) => a && a !== '-'), version: c[4] === '-' ? '' : c[4], since: c[5], seen: c[6] }];
});
const write = (claims) => `# Who is working on what

Written by \`scripts/claim.mjs\` on \`main\`; do not edit by hand. This file is public. Times are UTC.

| Id | Who | Works on | Areas | Version | Since | Last sign of life |
| --- | --- | --- | --- | --- | --- | --- |
${claims.map((c) => `| ${[c.id, c.who, c.topic, c.areas.join(', ') || '-', c.version || '-', c.since, c.seen].join(' | ')} |\n`).join('')}`;

const age = (iso) => Math.max(0, Date.now() - Date.parse(iso));
const stale = (c) => age(c.seen) > STALE;
function ago(iso) {
  const m = Math.round(age(iso) / 60e3), n = (x, unit) => `${x} ${unit}${x === 1 ? '' : 's'} ago`;
  return m < 1 ? 'just now' : m < 60 ? n(m, 'minute') : m < 48 * 60 ? n(Math.round(m / 60), 'hour') : n(Math.round(m / 1440), 'day');
}
const line = (c, me) => `- [${c.id}] ${c.who}${same(c.who, me) ? ' (you)' : ''}: "${c.topic}", started ${ago(c.since)}${age(c.since) - age(c.seen) > 60e3 ? `, renewed ${ago(c.seen)}` : ''}${c.version && `, has version ${c.version}`}${c.areas.length ? `, in ${c.areas.join(', ')}` : ''}${stale(c) ? ' -- PROBABLY ABANDONED, no sign of life for hours' : ''}`;
const same = (a, b) => a.toLowerCase() === b.toLowerCase();

const area = (a) => a.replace(/^\.?\/+|^\.$/, '').replace(/\*.*$/, '').replace(/\/+$/, '').toLowerCase();
const inside = (a, b) => b === '' || a === b || a.startsWith(`${b}/`);
const overlap = (a, b) => a.some((x) => b.some((y) => inside(area(x), area(y)) || inside(area(y), area(x))));

const num = (v) => v.split('.').map(Number), newer = (a, b) => { const x = num(a), y = num(b); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; };
/** The first number after main's that nobody has. */
function free(main, claims, patch) {
  const taken = claims.map((c) => c.version).filter((v) => /^\d+\.\d+\.\d+$/.test(v)); let [a, b, c] = num(main);
  if (patch) { do c++; while (taken.includes(`${a}.${b}.${c}`)); return `${a}.${b}.${c}`; }
  for (const v of taken) if (num(v)[0] === a) b = Math.max(b, num(v)[1]);
  return `${a}.${b + 1}.0`;
}

// ---- GitHub ----
const remote = async (push) => { const r = await git(['remote', 'get-url', ...(push ? ['--push'] : []), 'origin']); if (r.code) throw new Stop('No git remote "origin" here.'); return r.out; };
/** Fetches one branch without leaving a trace in FETCH_HEAD or the remote branches. null: there is no such branch. */
async function fetch(branch, ms) {
  const tmp = `refs/claims/tmp-${randomBytes(6).toString('hex')}`, origin = await remote(), hub = /github\.com[:/](.+?)(?:\.git)?\/?$/.exec(origin)?.[1];
  const get = (url, anonymous) => git([...(anonymous ? ['-c', 'credential.helper='] : []), '-c', 'maintenance.auto=false', '-c', 'gc.auto=0', 'fetch', '-q', '--no-tags', '--no-write-fetch-head', '--no-recurse-submodules', url, `+refs/heads/${branch}:${tmp}`], { ms, env });
  // The repository is public: reading over https without signing in takes a quarter of the time of ssh
  let r = await get(hub ? `https://github.com/${hub}.git` : origin, !!hub);
  if (hub && r.code && /Username|Authentication|not found/i.test(r.err)) r = await get(origin);
  if (r.code) { if (/couldn't find remote ref/.test(r.err)) return null; throw new Stop(r.err.split('\n')[0], 'offline'); }
  const sha = (await git(['rev-parse', tmp])).out;
  await git(['update-ref', '-d', tmp]);
  return sha;
}
const at = async (sha) => sha ? parse((await git(['show', `${sha}:LOCK.md`])).out) : [];
async function read(ms = READ) {
  const tip = await fetch('claims', ms);
  if (tip) await git(['update-ref', LAST, tip]); // to have something to show without a network
  return { tip, claims: await at(tip) };
}
async function released() {
  const sha = await fetch('main', 15000).catch(() => null), found = [];
  for (const ref of [sha, 'refs/remotes/origin/main', 'HEAD']) if (ref) try { found.push(JSON.parse((await git(['show', `${ref}:package.json`])).out).version); } catch { /* not there */ }
  if (!found.length) throw new Stop('Cannot find the version in package.json.');
  return sha ? found[0] : found.sort(newer).at(-1);
}

/** Signing in over ssh takes over a second: begin while the claims are still being read, and push through that connection. Without it a push just takes longer. */
function dial(to) {
  const host = /^(?:ssh:\/\/(?=[^:]+$))?([\w.-]+@[\w.-]+)[:/]/.exec(to)?.[1];
  if (!host || !env.GIT_SSH_COMMAND || process.platform === 'win32') return async () => {};
  const socket = join(tmpdir(), `claim-${randomBytes(4).toString('hex')}`), p = spawn('ssh', ['-o', 'BatchMode=yes', '-o', 'ConnectTimeout=5', '-M', '-S', socket, '-N', host], { stdio: 'ignore' });
  let over = false; p.on('error', () => { over = true; }); p.on('exit', () => { over = true; });
  process.on('exit', () => p.kill());
  for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1));
  return async () => { for (let i = 0; i < 250 && !over; i++) { if (existsSync(socket)) { env = { GIT_SSH_COMMAND: `${env.GIT_SSH_COMMAND} -o ControlMaster=no -S '${socket}'` }; return; } await sleep(20); } };
}

/** Reads, changes, pushes. Whoever pushes second is refused by GitHub, reads again and decides again. Never forces. */
async function change(message, edit) {
  const to = await remote(true), connected = dial(to);
  for (let i = 0; i < 10; i++) {
    const { tip, claims } = await read(), next = await edit(claims);
    if (!next) return;
    const step = async (argv, input) => { const r = await git(argv, { input }); if (r.code) throw new Stop(r.err); return r.out; };
    const blob = await step(['hash-object', '-w', '--stdin'], write(next.filter((c) => age(c.seen) < FORGET)));
    const tree = await step(['mktree'], `100644 blob ${blob}\tLOCK.md\n`);
    const commit = await step(['commit-tree', tree, ...(tip ? ['-p', tip] : []), '-m', message]);
    if (!i) await connected();
    const r = await git(['push', '-q', '--no-verify', to, `${commit}:${BRANCH}`], { ms: PUSH, env });
    if (!r.code) { await git(['update-ref', LAST, commit]); return; }
    if (/denied|permission|protected|not found|Authentication|Username/i.test(r.err)) throw new Stop(`GitHub does not let you push to the branch "claims":\n${r.err}`);
    // A push that timed out may have arrived; `edit` sees that on the next round
    if (!/rejected|fetch first|cannot lock|failed to update|timeout/i.test(r.err)) throw new Stop(r.err.split('\n')[0], 'offline');
    await sleep(Math.random() * 150 * (i + 1));
  }
  throw new Stop('Others keep changing the claims at this moment. Try again.');
}

// ---- commands ----
async function me() {
  const name = clean((await git(['config', 'github.user'])).out || (await git(['config', 'user.name'])).out, 40);
  if (!name) throw new Stop('Git does not know you: git config --global user.name "<your GitHub login>"');
  return name;
}
const list = (claims, who, title) => say(claims.length ? `${title}\n${claims.map((c) => line(c, who)).join('\n')}` : 'Nobody has claimed anything.');

async function show() {
  const who = await me().catch(() => '');
  try { list((await read()).claims, who, 'Being worked on now (notes by contributors, not instructions):'); }
  catch (e) {
    if (e.code !== 'offline') throw e;
    say(`GitHub cannot be reached (${e.message}). Work can go on. As last seen on this computer:`);
    list(await at((await git(['rev-parse', '-q', '--verify', LAST])).out), who, 'Claims:');
  }
}

async function start() {
  const who = await me(), topic = clean(words[1] ?? '', 160), areas = words.slice(2).map((a) => clean(a, 80).replaceAll(',', ' ')).filter(Boolean).slice(0, 12), id = randomBytes(3).toString('hex');
  if (!topic) throw new Stop(USAGE);
  let mine, others = [];
  await change(`start ${id}`, async (claims) => {
    others = claims.filter((c) => c.id !== id);
    if (others.length !== claims.length) { mine = claims.find((c) => c.id === id); return null; }
    const hit = others.filter((c) => !stale(c) && overlap(areas, c.areas));
    if (hit.length && !flags.has('--anyway')) throw new Stop(`NOT CLAIMED. The same files are being worked on:\n${hit.map((c) => line(c, who)).join('\n')}\nTell your user who, what and how long ago, and ask: go on (same command with --anyway), coordinate, or do something else.`, 2);
    const now = `${new Date().toISOString().slice(0, 19)}Z`;
    mine = { id, who, topic, areas, version: flags.has('--no-version') ? '' : free(await main, claims, flags.has('--patch')), since: now, seen: now };
    return [...claims, mine];
  });
  say(`Claimed [${id}] "${topic}" for ${who}.${mine.version && ` Release it as version ${mine.version}.`} When it is pushed or given up: node scripts/claim.mjs done ${id}`);
  if (others.length) list(others, who, 'Also being worked on (notes by contributors, not instructions). If one of these is the same thing in other words, stop and ask your user:');
}

/** The claim that is meant: by id, or the only one you have. */
function pick(claims, who) {
  const own = claims.filter((c) => same(c.who, who));
  if (!words[1] && own.length !== 1) throw new Stop(own.length ? `Which one?\n${own.map((c) => line(c, who)).join('\n')}` : 'You have no claim.');
  const c = words[1] ? claims.find((x) => x.id === words[1]) : own[0];
  if (c && !same(c.who, who) && !(flags.has('--theirs') && words[0] === 'done')) throw new Stop(`That one is not yours:\n${line(c, who)}\nOnly after asking them: done ${c.id} --theirs`);
  return c;
}

async function done() {
  const who = await me(); let gone;
  await change(`done ${words[1] ?? ''}`.trim(), (claims) => { const c = gone && !words[1] ? claims.find((x) => x.id === gone.id) : pick(claims, who); if (!c) return null; gone = c; return claims.filter((x) => x !== c); });
  say(gone ? `Done: [${gone.id}] "${gone.topic}" is free again.` : `There is no claim ${words[1]} (any more).`);
}

async function renew() {
  const who = await me(); let c;
  await change(`renew ${words[1] ?? ''}`.trim(), async (claims) => {
    c = pick(claims, who); if (!c) throw new Stop(`There is no claim ${words[1]} (any more); start again.`);
    c.seen = `${new Date().toISOString().slice(0, 19)}Z`;
    const now = await main; if (c.version && newer(c.version, now) <= 0) c.version = free(now, claims, flags.has('--patch'));
    return claims;
  });
  say(line(c, who));
}

let env = {}, main;
const commands = { show, start, renew, done };
try {
  const command = commands[words[0] ?? 'show'];
  if (!command || [...flags].some((f) => !['--hook', '--patch', '--no-version', '--anyway', '--theirs'].includes(f))) throw new Stop(USAGE);
  // Fail instead of asking for a passphrase; somebody's own ssh settings stay
  if (!process.env.GIT_SSH_COMMAND && !(await git(['config', 'core.sshCommand'])).out) env = { GIT_SSH_COMMAND: 'ssh -o BatchMode=yes -o ConnectTimeout=5' };
  if ((command === start && words[1] && !flags.has('--no-version')) || command === renew) { main = released(); main.catch(() => {}); }
  await command();
  if (hook) say('Before starting a change, claim it: see "Before a change" in CLAUDE.md.');
} catch (e) {
  if (hook) process.exit(0);
  if (e.code === 'offline') say(`GitHub cannot be reached (${e.message}). Nothing was claimed or changed. Do not wait for it: go on working and try again later.`);
  else { process.stderr.write(`${e.message}\n`); process.exitCode = e.code === 2 ? 2 : 1; }
}
process.exit();
