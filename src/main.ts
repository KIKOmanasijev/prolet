import '@fontsource/pixelify-sans/latin-600.css';
import '@fontsource/pixelify-sans/latin-ext-600.css';
import '@fontsource/pixelify-sans/cyrillic-600.css';
import './style.css';
import { atBar, blocked, buildWorld, COUNTER, fromBar, H, OX, OY, ROOF, SPAWN, W, type Dir } from '../shared/world.js';
import { cleanLook, HAIR_STYLES, LOOK_SIZES, randomLook, type Look } from '../shared/look.js';
import { ID_LEN, MAX_TARGETS, pack } from '../shared/audio.js';
import { resume, Updater } from './update.js';
import { apart, DUCK, loudness, mates as together, RANGE, WORTH } from '../shared/hearing.js';
import { DRINKS, NOTHING } from '../shared/drinks.js';
import { cleanStation, STATIONS, type Tuned } from '../shared/radio.js';
import { YELLS } from '../shared/yell.js';
import { MAP, cleanText, MAX_CHAT, MAX_NAME, type Player, type Scope, type ServerMsg } from '../shared/protocol.js';
import { sprite, type Canvas, type Ctx } from './canvas.js';
import { loadArt, pics } from './art.js';
import { fromWeb } from './art-web.js';
import { blinking, hash, Motion, RUN, sipping, Track, WALK } from './motion.js';
import { nightAt, Renderer, TILE, type Actor } from './render.js';
import { cup, micIcon, noteIcon, person, portrait, sign, tableIcon, thing, yellIcon, type Outfit } from './sprites.js';
import { Net, type Status } from './net.js';
import { READY, Waiter } from './waiter.js';
import { Voice } from './voice.js';
import { Sound } from './audio.js';
import { Radio } from './radio.js';
import { Dog } from './dog.js';

const $ = <E extends HTMLElement>(sel: string) => document.querySelector(sel) as E;
const world = buildWorld();
$<HTMLCanvasElement>('#logo').getContext('2d')!.drawImage(sign(), 0, 0);
for (;;) { // nothing can be drawn without the pictures
  try { await loadArt(fromWeb); break; } catch (e) { console.warn('art', e); (window as unknown as { again?: () => void }).again?.(); $('#enter').textContent = 'Slow connection, trying again…'; await new Promise((ok) => setTimeout(ok, 2500)); }
}
try { sessionStorage.removeItem('prolet-again'); } catch { /* storage blocked */ }
const renderer = new Renderer(world);
const sound = new Sound((bytes) => {
  // Through the server only for those who would really hear it, my table first
  const to = me.mic ? voice.indirect().map((id) => others.get(id)!).filter((p) => p && loudness(p, me) >= WORTH).sort((a, b) => Number(together(b, me)) - Number(together(a, me)) || apart(a, me) - apart(b, me)).map((p) => p.id) : [];
  if (to.length) net.sound(pack(to.slice(0, MAX_TARGETS), bytes));
});
const canvas = $<HTMLCanvasElement>('#game');
const ctx = canvas.getContext('2d', { alpha: false }) as Ctx;

/* ---------- state ---------- */

interface Body extends Player { track: Track; body: Motion; talking: boolean; bubble?: string; bubbleUntil: number; /** when the laptop was last opened or closed */ lidAt: number; yellUntil: number }
const others = new Map<string, Body>(); // everyone, including me once welcomed
let myId = '';
const me = { name: '', look: randomLook() as Look, x: SPAWN.x, y: SPAWN.y, dir: 0 as Dir, moving: false, vx: 0, vy: 0, table: null as number | null, seat: null as number | null, mic: false, drink: null as number | null, laptop: false };
const waiter = new Waiter(world);
const radio = new Radio(() => sound.context, () => { drawHotbar(); drawStations(); });
let tuned: Tuned = { s: 0, at: 0 }, music = true;
const fromDog = (): [number, number] => [1 - Math.hypot(dog.x - me.x, dog.y - me.y) / 15, (dog.x - me.x) / 9];
const dog = new Dog(world, Date.now(), () => sound.bark(...fromDog()), () => sound.whine(...fromDog()));
let dogNear = false;
const WAITER: Outfit = { look: [1, 0, 0, 6, 1, 0, 0], apron: '#33323c' }, BARTENDER: Outfit = { look: [0, 1, 1, 8, 0, 0, 0], apron: '#2f5a48' };
const voiceMode = { ptt: false, key: 'KeyK' };
let playing = false, night = 0, lastInput = Date.now(), hiddenAt = 0;
let near: number | null = null, bar = false;
let scope: Scope = 'all';

function saved() { try { return JSON.parse(localStorage.getItem('prolet') ?? '{}'); } catch { return {}; } }
{
  const s = saved();
  if (typeof s.name === 'string') me.name = cleanText(s.name, MAX_NAME);
  if (Array.isArray(s.look)) me.look = cleanLook(s.look);
  voiceMode.ptt = s.ptt === true;
  music = s.music !== false;
  if (Number.isInteger(s.closer) && Math.abs(s.closer) < 10) renderer.zoom = s.closer;
  if (typeof s.key === 'string' && !reserved(s.key)) voiceMode.key = s.key;
}
function save() {
  try { localStorage.setItem('prolet', JSON.stringify({ name: me.name, look: me.look, ptt: voiceMode.ptt, key: voiceMode.key, music, closer: renderer.zoom })); } catch { /* storage blocked */ }
}
/** Keys that already do something. */
function reserved(code: string) { return /^(Key[WASDEMITRLY]|Equal|Minus|NumpadAdd|NumpadSubtract|Arrow.*|Shift.*|Control.*|Alt.*|Meta.*|Digit\d|Enter|Escape|Tab|)$/.test(code); }
const touch = matchMedia('(pointer: coarse)').matches;
/** One secret per tab: it lets a reconnect continue as the same person. */
const key = (() => {
  let k = '';
  try { k = sessionStorage.getItem('prolet-key') ?? ''; } catch { /* storage blocked */ }
  if (!k) { k = [...crypto.getRandomValues(new Uint8Array(20))].map((b) => b.toString(16).padStart(2, '0')).join(''); try { sessionStorage.setItem('prolet-key', k); } catch { /* fine */ } }
  return k;
})();

/* ---------- network and voice ---------- */

const net = new Net(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/ws`,
  () => ({ t: 'hello', map: MAP, v: 4, key, name: me.name, look: me.look, x: me.x, y: me.y, dir: me.dir, table: me.table, seat: me.seat, mic: me.mic, drink: me.drink, laptop: me.laptop, radio: tuned }), onMessage, onStatus, undefined, (data) => {
    const from = new TextDecoder().decode(data.subarray(0, ID_LEN));
    const p = others.get(from);
    if (p && loudness(me, p) >= WORTH / 2 && voice.state(from) !== 'connected') void sound.hear(from, data.subarray(ID_LEN));
  });
const voice = new Voice(() => myId, (to, data) => net.send({ t: 'sig', to, data }), (id, track) => sound.play(id, track), () => drawTable());

/* ---------- new versions ---------- */

const updater = new Updater(
  () => {
    if (!playing) return !typing();
    const now = performance.now();
    return !typing() && menu.hidden && stations.hidden && !ask.open && !me.moving && !holding && $('#blocker').hidden && ![...others.values()].some((p) => p.mic && (p.id === myId ? sound.talking('me', now) : loudness(me, p) > 0.1 && sound.talking(p.id, now)));
  },
  () => ({ map: MAP, x: me.x, y: me.y, dir: me.dir, table: me.table, seat: me.seat, drink: me.drink, laptop: me.laptop, wantMic, ptt: voiceMode.ptt }),
  () => { if (playing) toast('A new version is here. The game refreshes by itself in a moment.'); },
);

function onStatus(s: Status) {
  if (s === 'online') { if (music) radio.play(tuned.s); return block(null); }
  if (s === 'connecting') return;
  if (s === 'offline') return toast('Connection lost. Coming back…');
  leaveLocally();
  if (s === 'old') {
    // Once by itself; a page that is still old after that has to be refreshed by hand
    if (updater.go(`map after ${MAP}`)) return;
    return block('The town was rebuilt', 'Refresh this page to come in.', 'Try again');
  }
  if (s === 'replaced') block('You are in another tab', 'The town is open with this same character somewhere else.', 'Continue here');
  if (s === 'full') block('The town is full', 'Too many people are here right now. Try again in a moment.', 'Try again');
}

function onMessage(m: ServerMsg) {
  switch (m.t) {
    case 'welcome': {
      myId = m.id;
      voice.ice = m.ice;
      if (m.radio && m.radio.at > tuned.at) tune(m.radio);
      const ids = new Set(m.players.map((p) => p.id));
      // Keep people the new server instance has not heard about yet for a few seconds
      const missing = [...others.keys()].filter((id) => !ids.has(id));
      const cameBack = new Set<string>();
      heard = cameBack;
      if (missing.length) setTimeout(() => { for (const id of missing) if (!cameBack.has(id) && heard === cameBack) removePlayer(id); }, 5000);
      for (const p of m.players) { if (!others.has(p.id)) waiter.known(p); upsert(p, true); }
      break;
    }
    case 'radio': {
      const s = cleanStation(m.s);
      if (s === null || m.at <= tuned.at) return;
      tune({ s, at: m.at });
      if (!m.by) return;
      const now = performance.now();
      info(`${m.by} put on ${STATIONS[s].name}`);
      if (m.mad) waiter.argue(m.mad.who, m.by, m.mad.line, now); else waiter.bartender.approve(now, STATIONS[s].name);
      return;
    }
    case 'player': heard.add(m.p.id); upsert(m.p); break;
    case 'left': removePlayer(m.id); break;
    case 'move': stepped(m.id, m.x, m.y, m.d, m.m); return;
    case 'moves': for (const [id, x, y, d, on] of m.m) stepped(id, x, y, d, on === 1); return;
    case 'chat': {
      say(m.name, m.text, m.scope);
      const b = others.get(m.id);
      if (b) { b.bubble = m.text; b.bubbleUntil = performance.now() + 4000 + m.text.length * 60; }
      return;
    }
    case 'yell': {
      const b = others.get(m.id), now = performance.now();
      if (!b) return;
      b.bubble = YELLS[m.line] ?? YELLS[0]; b.bubbleUntil = now + 2200; b.yellUntil = now + 900;
      dog.yell(b.body, now);
      info(`${m.id === myId ? 'You' : b.name} yelled at Serdzho`);
      return;
    }
    case 'sig': void voice.receive(m.from, m.data); return;
    case 'full': toast('Every chair at this table is taken'); if (me.table === null && !me.mic) sound.closeMic();
  }
  if (m.t === 'welcome' || (m.t === 'player' && m.p.id === myId)) refresh(); else refreshSoon();
}
function stepped(id: string, x: number, y: number, dir: Dir, moving: boolean) {
  const b = others.get(id);
  if (!b || id === myId) return;
  Object.assign(b, { x, y, dir, moving });
  b.track.add(x, y, performance.now());
}
let heard = new Set<string>();

function upsert(p: Player, quiet = false) {
  const old = others.get(p.id);
  if (p.id === myId) {
    me.drink = p.drink ?? null;
    me.laptop = !!p.laptop;
    if (p.table !== me.table || p.seat !== me.seat) {
      const sat = p.table !== null && me.table === null;
      Object.assign(me, { x: p.x, y: p.y, dir: p.dir, table: p.table, seat: p.seat, moving: false });
      if (p.table === null) { me.mic &&= p.mic; if (!me.mic) { holding = false; dropMic(); } setScope('all'); }
      else if (sat) { me.mic = p.mic; setScope('table'); applyMic(); }
    }
  } else if (!quiet && !old) gossip('came to town', p.name);
  else if (!quiet && old && p.table !== null && p.table === me.table && old.table !== p.table) info(`${p.name} joined the table`);
  const now = performance.now(), track = old?.track ?? new Track(), body = old?.body ?? new Motion(world, p.x, p.y, p.dir);
  if (!old || old.table !== p.table || old.seat !== p.seat || Math.hypot(old.x - p.x, old.y - p.y) > 6) {
    track.reset(p.x, p.y, now);
    // Walk to the chair, unless they already sat there when we came
    if (p.table !== null) body.sit(world.tables[p.table].seats[p.seat ?? 0], !old || quiet);
    else if (old && old.table !== null) body.stand();
    else body.place(p.x, p.y);
  }
  others.set(p.id, { ...p, track, body, talking: false, bubble: old?.bubble, bubbleUntil: old?.bubbleUntil ?? 0, lidAt: old && !quiet && !!old.laptop !== !!p.laptop ? now : old?.lidAt ?? -1e9, yellUntil: old?.yellUntil ?? 0 });
}

function removePlayer(id: string) {
  const p = others.get(id);
  if (!p || id === myId) return;
  others.delete(id);
  sound.drop(id);
  gossip('went home', p.name);
  refreshSoon();
}

/** One line for a whole group, so a crowd arriving does not flood the chat. */
const news = new Map<string, string[]>();
function gossip(what: string, name: string) {
  const names = news.get(what);
  if (names) { names.push(name); return; }
  news.set(what, [name]);
  setTimeout(() => {
    const all = news.get(what)!;
    news.delete(what);
    info(all.length > 3 ? `${all[0]}, ${all[1]} and ${all.length - 2} others ${what}` : `${list(all)} ${what}`);
  }, 700);
}

const mates = () => (me.table === null ? [] : [...others.values()].filter((p) => p.id !== myId && p.table === me.table));

/** Voice connections: my table always, and the nearest people around as long as one of us has a microphone on. */
let tableTalks = 0; // until when somebody at my table counts as speaking
const MAX_NEAR = 16, LINGER = 20_000;
const linger = new Map<string, number>();
function syncVoice() {
  const now = performance.now(), table = mates().map((p) => p.id), near: Body[] = [];
  for (const p of others.values()) {
    if (p.id === myId || together(me, p)) continue;
    const d = apart(me, p), had = (linger.get(p.id) ?? 0) > now;
    if (d > RANGE + (had ? 3 : 0)) { linger.delete(p.id); continue; }
    if (me.mic || p.mic) linger.set(p.id, now + LINGER); // push to talk should not start over every time
    else if (!had) continue;
    near.push(p);
  }
  near.sort((a, b) => apart(me, a) - apart(me, b));
  const ids = [...table, ...near.slice(0, MAX_NEAR).map((p) => p.id)];
  voice.sync(ids);
  sound.keep(ids);
  setLevels(ids);
}
/** While my table speaks, the rest of the room steps back a little; it never goes away. */
function setLevels(ids: Iterable<string>) {
  const now = performance.now();
  if (mates().some((p) => p.talking)) tableTalks = now + 900;
  for (const id of ids) { const p = others.get(id); if (p && id !== myId) sound.level(id, loudness(me, p) * (now < tableTalks && !together(me, p) ? DUCK : 1)); }
}
let refreshing = 0;
function refreshSoon() { refreshing ||= window.setTimeout(refresh, 120); }

function refresh() {
  clearTimeout(refreshing);
  refreshing = 0;
  syncVoice();
  drawTable();
  drawHotbar();
  const rest = [...others.values()].filter((p) => p.id !== myId);
  const box = $('#online');
  box.textContent = '';
  const total = document.createElement('em');
  total.textContent = `${rest.length + 1} in town`;
  box.append(total);
  // Whoever I can hear comes first
  const rank = (p: Body) => (muted.has(p.id) ? 0 : p.mic ? 0 : 100) + Math.min(99, apart(me, p));
  for (const p of rest.sort((a, b) => rank(a) - rank(b)).slice(0, 8)) {
    const d = document.createElement('button');
    d.type = 'button';
    d.className = `who${p.mic ? ' live' : ''}${muted.has(p.id) ? ' muted' : ''}`;
    d.title = muted.has(p.id) ? `Unmute ${p.name}` : `Mute ${p.name}`;
    d.setAttribute('aria-pressed', String(muted.has(p.id)));
    d.addEventListener('click', () => { d.blur(); toggleMute(p.id); refresh(); });
    d.textContent = p.table === null ? p.name : `${p.name} · ${world.tables[p.table]?.name ?? 'table'}`;
    box.append(d);
  }
}

/* ---------- tables and microphone ---------- */

const ask = $<HTMLDialogElement>('#ask');
/** `passed`: the table where I said not now, or just got up from; it asks again once I have been away */
let asking = 0, passed: number | null = null, stillFor = 0;
ask.addEventListener('close', () => { passed = asking; });

function list(names: string[]) {
  return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
}

function openAsk(table: number, byItself = false) {
  if (me.table !== null || ask.open) return;
  asking = table;
  stopWalking();
  const t = world.tables[table], here = [...others.values()].filter((p) => p.table === table);
  $('#ask-title').textContent = t.name;
  const people = $('#ask-people');
  people.textContent = '';
  for (const p of here) people.append(face({ look: p.look }));
  $('#ask-text').textContent = here.length
    ? `${list(here.map((p) => p.name))} ${here.length === 1 ? 'is' : 'are'} having coffee here. Do you want to join the conversation?`
    : 'Nobody is sitting here yet. Do you want to sit down and wait for your friends?';
  ask.showModal();
  // When it opens by itself, a key meant for something else must not switch on the microphone
  if (byItself) ask.focus(); else $('#ask-mic').focus();
}

async function sit(withMic: boolean) {
  wantMic = withMic;
  ask.close();
  sound.unlock();
  let mic = false;
  if (withMic) mic = await getMic(); else if (me.mic || sound.track) { me.mic = false; dropMic(); }
  if (!playing || me.table !== null) return;
  net.send({ t: 'sit', table: asking, mic: mic && !voiceMode.ptt });
  if (mic && voiceMode.ptt) toast(`Hold ${keyName()} to talk`);
  // No answer means no chair: do not leave the microphone open
  if (mic) setTimeout(() => { if (me.table === null && !ask.open && !me.mic) sound.closeMic(); }, 5000);
}

async function getMic() {
  try { await sound.openMic(); return true; } catch (e) {
    const name = (e as DOMException).name;
    toast(name === 'NotAllowedError' ? 'Microphone is blocked. Allow it in your browser settings.' : name === 'NotFoundError' ? 'No microphone found' : 'Could not open the microphone');
    return false;
  }
}

function stand() { if (me.table !== null) { passed = me.table; net.send({ t: 'stand' }); } }
/** People I do not want to hear, remembered for this tab. */
const muted = new Set<string>((() => { try { const v = JSON.parse(sessionStorage.getItem('prolet-muted') ?? '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []; } catch { return []; } })());
for (const id of muted) sound.mute(id, true);
function toggleMute(id: string) {
  const on = !muted.has(id);
  if (on) muted.add(id); else muted.delete(id);
  sound.mute(id, on);
  try { sessionStorage.setItem('prolet-muted', JSON.stringify([...muted])); } catch { /* storage blocked */ }
  const name = others.get(id)?.name ?? 'them';
  toast(on ? `You no longer hear ${name}. Only you muted them.` : `You hear ${name} again`);
  drawTable();
}
function applyMic() { if (sound.track) sound.track.enabled = me.mic; voice.setMic(sound.track); }
function dropMic() { voice.setMic(null); sound.closeMic(); }

let toldNear = false;
function setMic(on: boolean) {
  me.mic = on;
  applyMic();
  net.send({ t: 'mic', on });
  if (on && me.table === null && !toldNear) { toldNear = true; toast(touch ? 'Your mic is on. People near you can hear you.' : 'Your mic is on. People near you can hear you. M turns it off.'); }
  refresh();
}

/* Push to talk: the microphone stays open but silent until the key or button is held */
const keyName = () => voiceMode.key.replace(/^(Key|Numpad)/, '').replace(/^Backquote$/, '`');
let holding = false, releaseTimer = 0;
async function pttDown() {
  if (holding) return;
  holding = true;
  clearTimeout(releaseTimer);
  sound.unlock();
  if (!sound.track) {
    const ok = await getMic();
    if (ok && !holding) { setMic(false); return toast(`Ready. Hold ${keyName()} to talk`); }
    if (!ok) { holding = false; return; }
  }
  if (holding && !me.mic) setMic(true);
}
function pttUp() {
  if (!holding) return;
  holding = false;
  clearTimeout(releaseTimer);
  // A short tail, so the end of a word is not cut off
  releaseTimer = window.setTimeout(() => { if (!holding && voiceMode.ptt && me.mic) setMic(false); }, 200);
}
function setPtt(on: boolean) {
  if (voiceMode.ptt !== on) {
    voiceMode.ptt = on;
    holding = false;
    if (me.mic) setMic(false); // never surprise anyone with a live microphone
    save();
  }
  drawVoiceMode();
  drawTable();
}
function drawVoiceMode() {
  for (const b of document.querySelectorAll<HTMLElement>('[data-mode]')) b.setAttribute('aria-pressed', String((b.dataset.mode === 'ptt') === voiceMode.ptt));
  $('#t-key').hidden = !voiceMode.ptt;
  $('#talk').classList.toggle('hold', voiceMode.ptt);
  $('#mic-note').textContent = voiceMode.ptt ? 'Push to talk: your mic opens only while you hold the button.' : `Your mic turns on when you enter, and people near you hear you. ${touch ? 'The mic button' : 'M'} turns it off.`;
  $('#t-key').textContent = binding ? 'Press a key…' : `Talk key: ${keyName()}`;
}
let binding = false;
for (const b of document.querySelectorAll<HTMLElement>('[data-mode]')) b.addEventListener('click', () => setPtt(b.dataset.mode === 'ptt'));
$('#t-key').addEventListener('click', () => { binding = true; $('#t-key').blur(); drawVoiceMode(); });
window.addEventListener('keydown', (e) => {
  if (!binding) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  if (e.code !== 'Escape' && reserved(e.code)) return toast('That key is already used');
  binding = false;
  if (e.code !== 'Escape') { voiceMode.key = e.code; save(); }
  drawVoiceMode();
  drawTable();
}, true);

let micBusy = false;
/** The microphone is on from the start, until somebody switches theirs off. */
let wantMic = true;
async function defaultMic() {
  if (!wantMic || voiceMode.ptt || me.mic || micBusy) return;
  micBusy = true;
  const ok = await getMic();
  micBusy = false;
  if (!ok || me.mic) return;
  if (playing && wantMic && !voiceMode.ptt) setMic(true); else dropMic();
}
async function toggleMic() {
  if (voiceMode.ptt) return toast(touch ? 'Hold the microphone button to talk' : `Hold ${keyName()} to talk`);
  if (micBusy) return;
  micBusy = true;
  sound.unlock();
  const on = !me.mic && (await getMic());
  micBusy = false;
  wantMic = on;
  setMic(on);
}

/* ---------- ordering from the waiter ---------- */

const menu = $('#menu');
$('#menu-face').append(face(WAITER));
[...DRINKS, 'Nothing for now'].forEach((name, i) => {
  const b = document.createElement('button'), k = document.createElement('kbd');
  b.className = 'btn';
  k.textContent = `${i + 1}`;
  b.append(k);
  if (i < DRINKS.length) {
    const cv = Object.assign(document.createElement('canvas'), { width: 32, height: 32 }), im = thing(`menu${i}`);
    cv.getContext('2d')!.drawImage(im, (32 - im.width) >> 1, (32 - im.height) >> 1);
    b.append(cv);
  } else b.classList.add('none');
  b.append(name);
  b.addEventListener('click', () => { b.blur(); order(i); });
  $('#menu-list').append(b);
});
function order(i: number) {
  if (menu.hidden) return;
  // Ordering the same again still sends him to the bar
  waiter.served.delete(myId);
  me.drink = i < DRINKS.length ? i : NOTHING;
  const mine = others.get(myId);
  if (mine) mine.drink = me.drink;
  net.send({ t: 'order', drink: me.drink });
  menu.hidden = true;
}
$('#t-order').addEventListener('click', () => { $('#t-order').blur(); waiter.call(); toast('The waiter is on the way'); });

/* ---------- laptop ---------- */

function toggleLaptop() {
  if (me.table === null) return toast('Sit down first, then take out your laptop');
  net.send({ t: 'laptop', on: !me.laptop });
}
$('#t-laptop').addEventListener('click', () => { $('#t-laptop').blur(); toggleLaptop(); });

/* ---------- yelling at Serdzho ---------- */

function yell() { if (dogNear) net.send({ t: 'yell' }); }

/* ---------- radio ---------- */

const stations = $('#stations');
$('#stations-face').append(face(BARTENDER));
STATIONS.forEach((s, i) => {
  const b = document.createElement('button'), k = document.createElement('kbd'), name = document.createElement('b'), plays = document.createElement('small'), text = document.createElement('span');
  b.className = 'btn'; b.type = 'button';
  k.textContent = `${i + 1}`; name.textContent = s.name; plays.textContent = s.plays;
  text.append(name, plays);
  b.append(k, text);
  b.addEventListener('click', () => { b.blur(); choose(i); });
  $('#stations-list').append(b);
});
$('#stations-close').addEventListener('click', () => { stations.hidden = true; });
function drawStations() {
  $('#stations-now').textContent = !music ? 'Your radio is off. Press R to hear it.' : radio.state === 'silent' ? `${STATIONS[tuned.s].name} is not answering. Try another one?` : 'What shall we listen to?';
  stations.querySelectorAll('#stations-list .btn').forEach((b, i) => b.setAttribute('aria-pressed', String(i === tuned.s)));
}
function openStations() { stopWalking(); drawStations(); stations.hidden = false; }
function choose(i: number) {
  if (stations.hidden || i >= STATIONS.length) return;
  stations.hidden = true;
  if (i === tuned.s) return toast(`${STATIONS[i].name} is already on`);
  net.send({ t: 'move', x: me.x, y: me.y, d: me.dir, m: false }); // the server checks that we are at the bar
  net.send({ t: 'radio', s: i });
}
function tune(t: Tuned) {
  tuned = { s: t.s, at: t.at };
  if (playing && music) radio.play(tuned.s);
  drawStations();
}
function toggleMusic() {
  music = !music;
  save();
  if (music) { sound.unlock(); radio.play(tuned.s); } else radio.stop();
  toast(music ? `Radio on: ${STATIONS[tuned.s].name}` : 'Radio off, only for you');
  drawHotbar(); drawStations();
}

/* On phones the table panel is a sheet that the cup button opens and closes. The same condition is in style.css */
const phone = matchMedia('(max-width: 720px), (pointer: coarse)');
let sheet = false, toldCup = false;
function showSheet(on: boolean) {
  if (on) { closeChat(); $('#corner').classList.remove('open'); }
  sheet = on;
  drawTable();
}
phone.addEventListener('change', () => drawTable());
$('#t-close').addEventListener('click', () => showSheet(false));
$('#mini').addEventListener('click', () => { if (!phone.matches) return; const open = $('#corner').classList.toggle('open'); if (open && sheet) showSheet(false); });
// Whatever is open at the bottom pushes the microphone and the chat up
const sheets = ['#table-panel', '#menu', '#stations'].map((s) => $(s));
const measure = new ResizeObserver(() => {
  const under = Math.max(...sheets.map((s) => s.offsetHeight));
  $('#hud').style.setProperty('--under', `${under && under + 12}px`);
  $('#hud').classList.toggle('sheet', under > 0);
});
for (const s of sheets) measure.observe(s);
// The on-screen keyboard covers the page, so the chat moves above it
const screenView = window.visualViewport;
if (screenView) {
  const keys = () => $('#hud').style.setProperty('--keys', `${screenView.scale > 1.05 || !typing() ? 0 : Math.max(0, Math.round(innerHeight - screenView.height - screenView.offsetTop))}px`);
  for (const ev of ['resize', 'scroll'] as const) screenView.addEventListener(ev, keys);
}
/** A phone that locks its screen drops the call, so it stays awake at a table. */
let lock: WakeLockSentinel | null = null, locking = false;
async function stayAwake() {
  const want = () => touch && me.table !== null && !document.hidden;
  if (locking || !navigator.wakeLock || want() === !!(lock && !lock.released)) return;
  locking = true;
  try { if (want()) lock = await navigator.wakeLock.request('screen'); else { await lock?.release(); lock = null; } } catch { /* battery saver */ }
  locking = false;
}
document.addEventListener('visibilitychange', () => void stayAwake());

function drawTable() {
  const panel = $('#table-panel');
  if (me.table === null) sheet = false;
  else if (phone.matches && !toldCup) { toldCup = true; toast('Tap the cup for your table'); }
  panel.hidden = me.table === null || (phone.matches && !sheet);
  $('#s-table').setAttribute('aria-expanded', String(!panel.hidden));
  void stayAwake();
  if (me.table === null) return;
  panel.querySelector('h2')!.textContent = world.tables[me.table].name;
  const ul = panel.querySelector('ul')!;
  ul.textContent = '';
  const row = (id: string, name: string, status: string) => {
    const li = document.createElement('li'), a = document.createElement('b'), b = document.createElement('span');
    li.dataset.id = id; a.textContent = name; b.textContent = status;
    li.append(a, b);
    if (id !== 'me') {
      const m = document.createElement('button'), on = muted.has(id);
      m.type = 'button'; m.className = 'btn mute'; m.textContent = on ? 'Unmute' : 'Mute';
      m.setAttribute('aria-pressed', String(on)); m.setAttribute('aria-label', `${on ? 'Unmute' : 'Mute'} ${name}`);
      m.addEventListener('click', () => { m.blur(); toggleMute(id); });
      li.append(m);
    }
    ul.append(li);
  };
  row('me', `${me.name} (you)`, me.mic ? 'mic on' : 'mic off');
  for (const p of mates()) {
    row(p.id, p.name, muted.has(p.id) ? 'muted by you' : `${p.mic ? 'mic on' : 'mic off'}${voice.state(p.id) === 'connected' ? '' : ' · via server'}`);
  }
  $('#t-mic').textContent = voiceMode.ptt ? (me.mic ? 'Talking…' : 'Hold to talk') : me.mic ? 'Mic off' : 'Mic on';
  $('#t-mic').classList.toggle('live', me.mic);
  $('#t-laptop').textContent = me.laptop ? 'Close laptop' : 'Laptop on table';
}

/* ---------- chat ---------- */

const chat = $('#chat'), chatForm = $<HTMLFormElement>('#chat-form'), chatText = $<HTMLInputElement>('#chat-text'), log = $('#log');

function line(cls: string, text: string) {
  const p = document.createElement('p');
  p.className = cls;
  p.textContent = text;
  log.append(p);
  while (log.children.length > 80) log.firstChild!.remove();
  log.scrollTop = log.scrollHeight;
  setTimeout(() => p.classList.add('old'), 14_000);
}
const say = (name: string, text: string, s: Scope) => line(s, `${s === 'table' ? '[Table] ' : ''}<${name}> ${text}`);
const info = (text: string) => line('info', text);

function setScope(s: Scope) {
  scope = s === 'table' && me.table !== null ? 'table' : 'all';
  $('#scope').textContent = scope === 'table' ? 'Table' : 'Town';
  chatText.placeholder = scope === 'table' ? 'Say to your table' : 'Say to everyone';
}
function openChat() {
  if (sheet) showSheet(false);
  stopWalking();
  pttUp();
  chatForm.hidden = false;
  chat.classList.add('open');
  log.scrollTop = log.scrollHeight;
  chatText.focus();
  drawHotbar();
}
function closeChat() { chatForm.hidden = true; chat.classList.remove('open'); chatText.blur(); drawHotbar(); }

chatForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = cleanText(chatText.value, MAX_CHAT);
  chatText.value = '';
  if (text) net.send({ t: 'chat', scope, text });
  closeChat();
});
$('#scope').addEventListener('click', () => {
  if (me.table === null) toast('Sit at a table to chat just with it');
  setScope(scope === 'table' ? 'all' : 'table');
  chatText.focus();
});

/* ---------- hud ---------- */

let toastTimer = 0;
function toast(text: string) {
  const t = $('#toast');
  t.textContent = text;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => t.classList.remove('show'), 3500);
}

function block(title: string | null, text = '', button = '') {
  const b = $('#blocker');
  b.hidden = title === null;
  if (title === null) return;
  b.querySelector('h2')!.textContent = title;
  b.querySelector('p')!.textContent = text;
  b.querySelector('button')!.textContent = button;
}
$('#blocker button').addEventListener('click', () => { lastInput = Date.now(); hiddenAt = 0; block(null); net.start(); if (playing) { sound.unlock(); void defaultMic(); } });

function icon(slot: string, img: Canvas) {
  const cv = $<HTMLCanvasElement>(`${slot} canvas`), c = cv.getContext('2d')!;
  c.imageSmoothingEnabled = false;
  c.clearRect(0, 0, 16, 16);
  const k = Math.min(1, 16 / img.width, 16 / img.height), w = Math.round(img.width * k), h = Math.round(img.height * k);
  c.drawImage(img, (16 - w) >> 1, (16 - h) >> 1, w, h);
}
const chatIcon = sprite(16, 16, (r) => { r(1, 2, 14, 10, '#1c1420'); r(2, 3, 12, 8, '#fdf8ea'); r(3, 11, 4, 3, '#1c1420'); r(4, 10, 2, 3, '#fdf8ea'); for (const x of [4, 7, 10]) r(x, 6, 2, 2, '#34448c'); });
const linkIcon = sprite(16, 16, (r) => { r(1, 3, 14, 10, '#1c1420'); r(2, 4, 12, 8, '#f3dfa6'); for (let i = 0; i < 6; i++) { r(2 + i, 4 + i, 1, 1, '#a8713f'); r(13 - i, 4 + i, 1, 1, '#a8713f'); } r(7, 8, 2, 3, '#c0392b'); });

function drawHotbar() {
  icon('#s-mic', micIcon(me.mic));
  icon('#talk', micIcon(me.mic));
  $('#talk').classList.toggle('on', me.mic);
  icon('#s-table', me.table === null ? tableIcon() : cup());
  icon('#s-chat', chatIcon);
  icon('#s-yell', yellIcon());
  icon('#s-laptop', thing(me.laptop ? 'laptop3' : 'lapshut3'));
  $('#s-laptop').hidden = me.table === null;
  $('#s-laptop').classList.toggle('on', me.laptop);
  $('#s-laptop').setAttribute('aria-pressed', String(me.laptop));
  icon('#s-link', linkIcon);
  icon('#s-radio', noteIcon(music));
  $('#s-radio').classList.toggle('idle', !music);
  $('#s-radio').setAttribute('aria-pressed', String(music));
  $('#s-mic').classList.toggle('on', me.mic);
  $('#s-table').classList.toggle('on', me.table !== null || near !== null || bar);
  $('#s-table').classList.toggle('idle', me.table === null && near === null && !bar);
  $('#s-chat').classList.toggle('on', !chatForm.hidden);
}

function tableAction() {
  if (me.table !== null) stand();
  else if (bar) { if (stations.hidden) openStations(); else stations.hidden = true; }
  else if (near !== null) openAsk(near);
  else toast('Walk up to a table first');
}
async function invite() {
  try { await navigator.clipboard.writeText(location.origin); toast('Invite link copied'); } catch { toast(location.origin); }
}
const actions: [string, string, () => void][] = [
  ['#s-mic', 'Microphone', () => { if (!voiceMode.ptt) void toggleMic(); }], ['#s-table', 'Table', () => { if (phone.matches && me.table !== null) showSheet(!sheet); else tableAction(); }],
  ['#s-chat', 'Chat', () => (chatForm.hidden ? openChat() : closeChat())], ['#s-link', 'Copy invite link', () => void invite()],
  ['#s-radio', 'Radio', toggleMusic], ['#s-laptop', 'Laptop', toggleLaptop], ['#s-yell', 'Yell at Serdzho', yell],
];
for (const [sel, name, run] of actions) {
  const b = $(sel);
  b.addEventListener('click', () => { b.blur(); run(); });
  b.addEventListener('pointerenter', () => { $('#slot-name').textContent = sel === '#s-table' && me.table !== null ? 'Leave table' : sel === '#s-laptop' ? (me.laptop ? 'Put the laptop away' : 'Put your laptop on the table') : sel === '#s-table' && bar ? 'Change the music' : sel === '#s-radio' ? `Radio: ${!music ? 'off' : radio.state === 'silent' ? `${STATIONS[tuned.s].name}, no signal` : STATIONS[tuned.s].name}` : name; });
  b.addEventListener('pointerleave', () => { $('#slot-name').textContent = ''; });
}
for (const sel of ['#t-mic', '#talk']) $(sel).addEventListener('click', () => { $(sel).blur(); if (!voiceMode.ptt) void toggleMic(); });
for (const sel of ['#t-mic', '#s-mic', '#talk']) {
  const b = $(sel);
  b.addEventListener('pointerdown', (e) => { if (!voiceMode.ptt) return; lastInput = Date.now(); b.setPointerCapture(e.pointerId); void pttDown(); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) b.addEventListener(ev, pttUp);
  b.addEventListener('contextmenu', (e) => e.preventDefault());
}
$('#t-leave').addEventListener('click', stand);
$('#ask-mic').addEventListener('click', () => void sit(true));
$('#ask-quiet').addEventListener('click', () => void sit(false));
$('#ask-no').addEventListener('click', () => ask.close());

function face(o: Outfit) {
  const cv = Object.assign(document.createElement('canvas'), { width: 24, height: 24 });
  cv.getContext('2d')!.drawImage(portrait(o), 0, 0);
  return cv;
}

/* minimap: a shrunken copy of the painted ground */
const MINI = 2;
const mini = $<HTMLCanvasElement>('#mini'), mc = mini.getContext('2d')!;
const small = sprite(W * MINI, H * MINI, (_, c) => {
  c.drawImage(pics.mini, 0, 0, W * MINI, H * MINI);
  c.imageSmoothingEnabled = true;
  c.drawImage(pics.roof, ROOF.x * MINI, ROOF.y * MINI, ROOF.w * MINI, ROOF.h * MINI);
});
function drawMini() {
  const w = mini.width, h = mini.height;
  const x = Math.round(Math.max(0, Math.min(W * MINI - w, me.x * MINI - w / 2))), y = Math.round(Math.max(0, Math.min(H * MINI - h, me.y * MINI - h / 2)));
  mc.imageSmoothingEnabled = false;
  mc.drawImage(small, -x, -y);
  mc.drawImage(cup(), Math.round((OX + 12) * MINI - x - 6), Math.round((OY + 6) * MINI - y - 6));
  const dot = (px: number, py: number, color: string) => { const a = Math.round(px * MINI - x), b = Math.round(py * MINI - y); mc.fillStyle = '#12101f'; mc.fillRect(a - 3, b - 3, 6, 6); mc.fillStyle = color; mc.fillRect(a - 2, b - 2, 4, 4); };
  for (const p of others.values()) if (p.id !== myId) dot(p.x, p.y, '#ffffff');
  dot(me.x, me.y, '#ffe57a');
}

/* ---------- input ---------- */

const held = new Set<string>();
const MOVES: Record<string, [number, number]> = {
  KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
};
let stick: { id: number; x: number; y: number; dx: number; dy: number } | null = null;

function stopWalking() { held.clear(); stick = null; $('#stick').hidden = true; }
const typing = () => document.activeElement instanceof HTMLInputElement;

window.addEventListener('keydown', (e) => {
  lastInput = Date.now();
  if (!playing || e.ctrlKey || e.metaKey || e.altKey) return;
  if (typing()) { if (e.code === 'Escape') closeChat(); return; }
  if (ask.open && MOVES[e.code] && !e.repeat) ask.close(); // walking on means: not now
  if (ask.open || !$('#blocker').hidden) return;
  if (voiceMode.ptt && e.code === voiceMode.key) { e.preventDefault(); if (!e.repeat) void pttDown(); return; }
  if (!menu.hidden && /^Digit[1-9]$/.test(e.code)) return order(Number(e.code.slice(5)) - 1);
  if (!stations.hidden) { if (/^Digit[1-8]$/.test(e.code)) return choose(Number(e.code.slice(5)) - 1); if (e.code === 'Escape') { stations.hidden = true; return; } }
  if (/^(Equal|NumpadAdd)$/.test(e.code)) return zoomBy(1);
  if (/^(Minus|NumpadSubtract)$/.test(e.code)) return zoomBy(-1);
  // Physical keys, so WASD also works with a Macedonian layout
  if (MOVES[e.code]) {
    e.preventDefault();
    if (me.table !== null) { if (!e.repeat) toast('Press E to leave the table'); return; }
    held.add(e.code);
    return;
  }
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { held.add('Shift'); return; }
  if (e.repeat || document.activeElement instanceof HTMLButtonElement && (e.code === 'Enter' || e.code === 'Space')) return;
  if (e.code === 'KeyE') { e.preventDefault(); tableAction(); }
  if (e.code === 'KeyM') void toggleMic();
  if (e.code === 'KeyI') void invite();
  if (e.code === 'KeyR') toggleMusic();
  if (e.code === 'KeyL') toggleLaptop();
  if (e.code === 'KeyY') yell();
  if (e.code === 'Enter' || e.code === 'KeyT') { e.preventDefault(); openChat(); }
});
window.addEventListener('keyup', (e) => { if (e.code === voiceMode.key) pttUp(); held.delete(e.code); if (e.code.startsWith('Shift')) held.delete('Shift'); });
window.addEventListener('blur', () => { fingers.clear(); pinch = null; stopWalking(); pttUp(); });

function zoomBy(step: number) {
  const fit = renderer.fit(canvas.width, canvas.height), z = Math.max(1, Math.round(dpr), Math.min(fit * 2, fit + renderer.zoom + step)) - fit;
  if (z === renderer.zoom) return;
  renderer.zoom = z;
  save();
}
let wheel = 0;
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  if (!playing) return;
  wheel += e.deltaMode ? e.deltaY * 40 : e.ctrlKey ? e.deltaY * 8 : e.deltaY;
  if (Math.abs(wheel) < 90) return;
  zoomBy(wheel < 0 ? 1 : -1);
  wheel = 0;
}, { passive: false });

/* Two fingers: closer or further away */
const fingers = new Map<number, [number, number]>();
let pinch: { apart: number; size: number } | null = null;
const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
canvas.addEventListener('pointerdown', (e) => {
  lastInput = Date.now();
  if (!playing) return;
  if (!chatForm.hidden) closeChat();
  $('#corner').classList.remove('open');
  if (e.pointerType !== 'mouse') {
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (fingers.size === 2) { stopWalking(); pinch = { apart: Math.max(20, spread()), size: renderer.fit(canvas.width, canvas.height) + renderer.zoom }; }
    if (fingers.size > 1) return;
  }
  if (me.table !== null) return;
  // Click a nearby table to join it, or the bar to change the music
  const [vx, vy] = view, x = (e.clientX * dpr) / renderer.scale / TILE + vx, y = (e.clientY * dpr) / renderer.scale / TILE + vy;
  if (bar && x > COUNTER.x0 && x < COUNTER.x1 + 1 && y > COUNTER.y0 - 1.5 && y < COUNTER.y1 + 1) return openStations();
  if (near !== null) {
    const t = world.tables[near];
    if (x > t.x - 1 && x < t.x + t.w + 1 && y > t.y - 2.2 && y < t.y + 2.2) return openAsk(near);
  }
  if (e.pointerType === 'mouse') return;
  canvas.setPointerCapture(e.pointerId);
  stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
  Object.assign($('#stick').style, { left: `${e.clientX}px`, top: `${e.clientY}px` });
  $('#stick i').style.transform = '';
  $('#stick').hidden = false;
});
canvas.addEventListener('pointermove', (e) => {
  if (fingers.has(e.pointerId)) fingers.set(e.pointerId, [e.clientX, e.clientY]);
  if (pinch) return zoomBy(Math.round((pinch.size * spread()) / pinch.apart) - renderer.fit(canvas.width, canvas.height) - renderer.zoom);
  if (stick?.id !== e.pointerId) return;
  const dx = e.clientX - stick.x, dy = e.clientY - stick.y, d = Math.hypot(dx, dy), k = d > 50 ? 50 / d : 1;
  stick.dx = d < 10 ? 0 : (dx * k) / 50;
  stick.dy = d < 10 ? 0 : (dy * k) / 50;
  $('#stick i').style.transform = `translate(${dx * k}px, ${dy * k}px)`;
});
for (const ev of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(ev, (e) => { fingers.delete(e.pointerId); if (fingers.size < 2) pinch = null; if (stick?.id === e.pointerId) stopWalking(); });

/* ---------- loop ---------- */

let dpr = 1, view = [0, 0], last = performance.now(), sentAt = 0, sentMoving = false, slowAt = 0, placeName = '';

function resize() {
  dpr = Math.min(3, window.devicePixelRatio || 1);
  canvas.width = Math.round(canvas.clientWidth * dpr);
  canvas.height = Math.round(canvas.clientHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

function walk(dt: number, now: number, body?: Motion) {
  let dx = stick?.dx ?? 0, dy = stick?.dy ?? 0;
  for (const k of held) if (MOVES[k]) { dx += MOVES[k][0]; dy += MOVES[k][1]; }
  const len = Math.hypot(dx, dy), free = me.table === null && !body?.busy;
  // Pushing the stick all the way runs, like Shift
  const speed = !free || len < 0.05 ? 0 : held.has('Shift') || (stick && len > 0.92) ? RUN : WALK * (stick ? Math.min(1, len * 1.3) : 1);
  // Bodies need a moment to get going, and stop a bit faster than they start
  const k = free ? 1 - Math.exp(-dt * (speed ? 11 : 18)) : 1;
  me.vx += ((speed ? (dx / len) * speed : 0) - me.vx) * k;
  me.vy += ((speed ? (dy / len) * speed : 0) - me.vy) * k;
  me.moving = free && (speed > 0 || Math.hypot(me.vx, me.vy) > 0.25);
  if (me.moving) {
    const nx = me.x + me.vx * dt, ny = me.y + me.vy * dt;
    if (!blocked(world, nx, me.y)) me.x = nx; else me.vx = 0;
    if (!blocked(world, me.x, ny)) me.y = ny; else me.vy = 0;
    if (speed) me.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 2 : 1) : dy > 0 ? 0 : 3;
  } else me.vx = me.vy = 0;
  if ((me.moving && now - sentAt > 90) || me.moving !== sentMoving) {
    sentAt = now; sentMoving = me.moving;
    if (me.table === null) net.send({ t: 'move', x: me.x, y: me.y, d: me.dir, m: me.moving });
  }
}

let nearBy = Infinity; // metres to that table
function findNear() {
  if (me.table !== null) return null;
  let best: number | null = null, dist = 1.9;
  nearBy = Infinity;
  for (const t of world.tables) {
    const d = Math.hypot(Math.max(t.x - me.x, 0, me.x - t.x - t.w), Math.max(t.y - me.y, 0, me.y - t.y - 1));
    if (d < dist) { dist = nearBy = d; best = t.id; }
  }
  return best;
}

let lift = 0; // an open menu covers the bottom of the screen, so the picture moves up a little
let beats = 0;
function frame(now: number) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const actors: Actor[] = [];
  let camX = me.x, camY = me.y;
  lift += ((!menu.hidden || !stations.hidden || sheet ? 1 : 0) - lift) * (1 - Math.exp(-dt * 6));

  if (playing) {
    const mine = others.get(myId)?.body, clock = Date.now();
    walk(dt, now, mine);
    const b = me.table === null && !mine?.busy && atBar(me.x, me.y), n = mine?.busy || b ? null : findNear();
    if (n !== near || b !== bar) { near = n; bar = b; if (!b) stations.hidden = true; drawHotbar(); }
    // Stop beside a table and it asks by itself
    if (me.table === null && !mine?.busy && n !== passed) passed = null;
    stillFor = n !== null && n !== passed && nearBy < 1.5 && !me.moving && !held.size && !stick && !typing() && !ask.open && $('#blocker').hidden ? stillFor + dt : 0;
    if (stillFor > 0.4) { stillFor = 0; openAsk(n!, true); }
    for (const p of others.values()) {
      if (p.id === myId) Object.assign(p, { x: me.x, y: me.y, dir: me.dir, moving: me.moving, mic: me.mic, table: me.table });
      const b = p.body;
      b.update(dt, p.id === myId ? me : p.track.at(now));
      if (p.bubble && now > p.bubbleUntil) p.bubble = undefined;
      p.talking = p.id === myId ? me.mic && sound.talking('me', now) : p.mic && loudness(me, p) > 0 && sound.talking(p.id, now);
      const seated = b.down >= 1 && p.table !== null, served = seated ? waiter.served.get(p.id) ?? null : null;
      let { anim, frame } = b.pose(now), sip = null as number | null;
      const lid = now - p.lidAt < 260 ? 'half' : p.laptop ? 'open' : null;
      if (seated && (p.talking || now < p.yellUntil)) { anim = 'talk'; frame = Math.floor(now / 340) % 4; }
      else if (served !== null && (sip = sipping(p.id, clock)) !== null) { anim = 'sip'; frame = sip; }
      else if (seated && lid === 'open') { anim = 'type'; const t = (clock + hash(p.id)) % 7000; frame = t < 5000 ? Math.floor(t / 125) % 4 : 0; } // stops to think now and then
      actors.push({
        id: p.id, name: p.name, outfit: { look: p.look }, x: b.x, y: b.y, anim, frame, heading: b.heading, blink: blinking(p.id, clock),
        seat: b.seated && p.table !== null ? { table: p.table, dir: world.tables[p.table].seats[p.seat ?? 0].dir } : null,
        atTable: p.table !== null || p.mic, mic: p.mic, muted: muted.has(p.id), talking: p.talking, bubble: p.bubble,
        laptop: seated ? lid : null, cup: sip === null ? served : null, holds: sip === null ? null : { drink: served!, tray: false },
      });
    }
    if (mine) { camX = mine.x; camY = mine.y; }
    const seated = [...others.values()].filter((p) => p.table !== null && p.body.down >= 1);
    dog.update(dt, now, clock, seated.map((p) => ({ id: p.id, table: p.table!, x: p.x, y: p.y })));
    const close = !!mine && !dog.sad && Math.hypot(dog.x - mine.x, dog.y - mine.y) < 2.8;
    if (close !== dogNear) { dogNear = close; $('#s-yell').hidden = !close; }
    waiter.update(dt, now, [...others.values()].filter((p) => p.table === null || p.body.down >= 1).map((p) => ({ id: p.id, name: p.name, table: p.table, x: p.x, y: p.y, drink: p.drink })), myId);
    const staff = { seat: null, atTable: false, mic: false, talking: false, npc: true }, j = waiter.bartender;
    actors.push({ ...staff, id: 'waiter', name: 'Waiter', outfit: WAITER, x: waiter.x, y: waiter.y, ...waiter.pose(now), heading: waiter.body.heading, blink: blinking('waiter', clock), bubble: waiter.bubble, holds: waiter.carry === null ? null : { drink: waiter.carry, tray: true } });
    actors.push({ ...staff, id: 'bartender', name: 'Bartender', outfit: BARTENDER, x: j.x, y: j.y, ...j.pose(now, now), heading: j.heading, blink: blinking('bartender', clock), bubble: j.bubble, holds: j.holding === null ? null : { drink: j.holding, tray: false } });
    const wanted = me.table !== null && waiter.asking(myId);
    if (menu.hidden === wanted) {
      menu.hidden = !wanted;
      if (wanted && sheet) showSheet(false);
      menu.querySelector('p')!.textContent = `Hi ${me.name}! What will you drink?`;
    }
  } else {
    // Title screen: drift around the bar
    camX = OX + 12 + Math.sin(now / 9000) * 16;
    camY = OY - 6 + Math.cos(now / 11000) * 11;
  }

  if (now - slowAt > 150) {
    slowAt = now;
    if (playing) {
      drawMini();
      radio.mix(fromBar(me.x, me.y), [...others.values()].some((p) => p.talking && (p.id === myId || loudness(me, p) > 0.1)));
      if (++beats % 3 === 0) syncVoice(); else setLevels(sound.known());
      for (const li of document.querySelectorAll<HTMLElement>('#table-panel li')) li.classList.toggle('talking', !!others.get(li.dataset.id === 'me' ? myId : li.dataset.id!)?.talking);
      const p = world.places.find((q) => me.x >= q.x0 && me.x < q.x1 && me.y >= q.y0 && me.y < q.y1);
      if (p && p.name !== placeName) showPlace(p.name, p.sub);
      nap();
    }
  }
  const w = canvas.width, h = canvas.height;
  camY += (lift * h * 0.17) / renderer.scale / TILE;
  const table = near === null ? null : world.tables[near];
  renderer.draw(ctx, w, h, {
    dog: playing ? { x: dog.x, y: dog.y, heading: dog.heading, bubble: dog.bubble, hint: dogNear && !touch ? '[Y] Yell' : undefined, ...dog.pose(now) } : null,
    actors, me: playing ? myId : null, camX, camY, time: now, night,
    ready: playing && waiter.bartender.ready !== null ? { drink: waiter.bartender.ready, ...READY } : null,
    hint: !playing || ask.open ? null : table ? { x: table.x + table.w / 2, y: table.y, label: touch ? 'Tap to join' : '[E] Join table' }
      : bar && stations.hidden ? { x: me.x, y: me.y - 1.15, label: touch ? 'Tap the bar to change the music' : '[E] Change the music' } : null,
  });
  view = renderer.view;
}

let placeTimer = 0;
function showPlace(name: string, sub: string) {
  placeName = name;
  const el = $('#place');
  el.querySelector('b')!.textContent = name;
  el.querySelector('span')!.textContent = sub;
  el.classList.add('show');
  clearTimeout(placeTimer);
  placeTimer = window.setTimeout(() => el.classList.remove('show'), 2600);
}

/** Forgotten tabs disconnect, so they do not keep the server running for nothing. */
function nap() {
  if (!$('#blocker').hidden) return;
  const idle = Date.now() - lastInput;
  if (idle < (me.table === null ? 20 : 120) * 60_000) return;
  leaveLocally();
  net.stop(true);
  block('You dozed off', 'Nothing happened for a while, so your chair was given away.', 'Wake up');
}
document.addEventListener('visibilitychange', () => { hiddenAt = document.hidden ? Date.now() : 0; });
// Talking, or listening to somebody, counts as being here
setInterval(() => {
  const now = performance.now();
  if (playing && [...others.values()].some((p) => p.mic && (p.id === myId ? me.mic && sound.talking('me', now) : loudness(me, p) > 0.1 && sound.talking(p.id, now)))) lastInput = Date.now();
}, 1000);
setInterval(() => { if (playing && hiddenAt) nap(); }, 30_000); // frames stop in a hidden tab

function leaveLocally() {
  radio.stop();
  stations.hidden = true;
  if (ask.open) ask.close();
  dropMic();
  Object.assign(me, { table: null, seat: null, mic: false, drink: null, laptop: false });
  dogNear = false; $('#s-yell').hidden = true;
  holding = false;
  menu.hidden = true;
  if (blocked(world, me.x, me.y)) Object.assign(me, SPAWN);
  others.clear();
  voice.sync([]);
  setScope('all');
  drawTable();
}

const updateNight = () => { night = nightAt(new Date()); };
updateNight();
drawVoiceMode();
setInterval(updateNight, 60_000);

window.addEventListener('pagehide', () => { if (playing && !updater.leaving) net.stop(true); });
window.addEventListener('pageshow', (e) => { if (e.persisted && playing) { leaveLocally(); net.start(); } });

/* ---------- join screen ---------- */

const nameInput = $<HTMLInputElement>('#name');
nameInput.value = nameInput.value || me.name;
$<HTMLButtonElement>('#enter').disabled = false;
$('#enter').textContent = 'Enter Kočani';

const LABELS = ['Skin', 'Hair', 'Hair color', 'Shirt', 'Pants', 'Beard', 'Glasses'];
const rows = LABELS.map((label, i) => {
  const row = document.createElement('div');
  row.className = 'look';
  const text = document.createElement('span');
  const button = (sym: string, step: number, name: string) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'btn'; b.textContent = sym; b.setAttribute('aria-label', `${name} ${label.toLowerCase()}`);
    b.addEventListener('click', () => { me.look[i] = (me.look[i] + step + LOOK_SIZES[i]) % LOOK_SIZES[i]; drawPreview(); });
    return b;
  };
  row.append(button('<', -1, 'Previous'), text, button('>', 1, 'Next'));
  $('#looks').append(row);
  return () => { text.textContent = i === 1 ? HAIR_STYLES[me.look[1]] : i > 4 ? `${label}: ${me.look[i] ? 'yes' : 'no'}` : label; };
});
let turn = 0;
function drawPreview() {
  const c = $<HTMLCanvasElement>('#preview').getContext('2d')!, walking = turn % 64 > 23;
  c.fillStyle = '#6f9550'; c.fillRect(0, 0, 56, 64); c.fillStyle = '#5f8543'; c.fillRect(0, 50, 56, 14);
  c.fillStyle = 'rgba(18,14,34,.25)'; c.fillRect(19, 55, 18, 4);
  c.drawImage(person({ look: me.look }, walking ? 'walk' : 'idle', walking ? Math.floor((turn % 64 - 24) / 5) % 8 : 0, walking ? turn % 8 : Math.floor(turn / 6) % 4), 4, 1);
  for (const r of rows) r();
}
drawPreview();
setInterval(() => { if (!playing) { turn++; drawPreview(); } }, 95);
$('#random').addEventListener('click', () => { me.look = randomLook(); drawPreview(); });

$('#join-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = cleanText(nameInput.value, MAX_NAME);
  if (!name) { nameInput.value = ''; return nameInput.reportValidity(); }
  me.name = name;
  save();
  // Friends arriving together should not stand on top of each other
  for (let i = 0; i < 20; i++) {
    const x = SPAWN.x + (Math.random() - 0.5) * 5, y = SPAWN.y + (Math.random() - 0.5) * 3;
    if (!blocked(world, x, y)) { me.x = x; me.y = y; break; }
  }
  nameInput.blur();
  enter();
});

function enter() {
  sound.unlock();
  if (music) radio.play(tuned.s);
  playing = true;
  $('#join').hidden = true;
  $('#hud').hidden = false;
  setScope('all');
  drawHotbar();
  info(touch ? 'Drag anywhere to walk. Two fingers zoom. Stop at a table to sit down.' : 'Walk with WASD, hold Shift to run. Stop at a table to sit down. M: microphone, Enter: chat, L: laptop, scroll: zoom.');
  net.start();
  void defaultMic();
}

// Back after a new version: same place, same chair, no questions
const before = resume();
if (before && me.name) {
  const { map, ptt, wantMic: want, ...was } = before;
  const at = map === MAP && (was.table !== null ? !!world.tables[was.table]?.seats[was.seat ?? -1] : !blocked(world, was.x, was.y));
  Object.assign(me, at ? was : SPAWN);
  voiceMode.ptt = ptt; wantMic = want;
  drawVoiceMode();
  enter();
  toast('Updated to the new version');
  // The browser may keep the sound off until the first tap or key
  const wake = () => { sound.unlock(); if (music) radio.play(tuned.s); };
  for (const ev of ['pointerdown', 'keydown'] as const) window.addEventListener(ev, wake, { once: true, capture: true });
}

void document.fonts.load('600 20px "Pixelify Sans"', 'AБ').catch(() => {});
requestAnimationFrame(frame);
