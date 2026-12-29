import '@fontsource/pixelify-sans/latin-600.css';
import '@fontsource/pixelify-sans/latin-ext-600.css';
import '@fontsource/pixelify-sans/cyrillic-600.css';
import './style.css';
import { atBar, atStation, blocked, buildWorld, COUNTER, fromBar, H, OX, OY, ROOF, SPAWN, STATION, W, type Dir } from '../shared/world.js';
import { crashes, drive, inCar, parkedCars, REACH, type Car, type CarStep } from '../shared/cars.js';
import { BODIES, cleanLook, HAIR_STYLES, isGirl, isPig, LOOK_SIZES, PIG, randomGirl, randomLook, type Look } from '../shared/look.js';
import { girlName, pigName } from '../shared/names.js';
import { ID_LEN, MAX_TARGETS, pack, packAll } from '../shared/audio.js';
import { resume, Updater, VERSION } from './update.js';
import { apart, loudness, mates as together, RANGE, townwide, WORTH } from '../shared/hearing.js';
import { BANK, inReach, isOwner, OWNER } from '../shared/bank.js';
import { DRINKS, NOTHING, TO_GO } from '../shared/drinks.js';
import { cleanStation, STATIONS, type Tuned } from '../shared/radio.js';
import { YELLS } from '../shared/yell.js';
import { MAP, cleanText, MAX_CHAT, MAX_NAME, type Player, type ServerMsg } from '../shared/protocol.js';
import { sprite, type Canvas, type Ctx } from './canvas.js';
import { loadArt, pics } from './art.js';
import { fromWeb } from './art-web.js';
import { blinking, hash, Motion, RUN, sipping, Track, WALK } from './motion.js';
import type { View3D } from './three/view.js';
import { nightAt, Renderer, TILE, type Actor } from './render.js';
import { bankIcon, cup, micIcon, noteIcon, person, portrait, sign, tableIcon, thing, yellIcon, type Outfit } from './sprites.js';
import { Net, type Status } from './net.js';
import { READY, Waiter } from './waiter.js';
import { Voice } from './voice.js';
import { Sound } from './audio.js';
import { Radio } from './radio.js';
import { Dog } from './dog.js';
import { Regulars } from './bots.js';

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
  if (!me.mic) return;
  const ears = [...others.values()].filter((p) => p.id !== myId && loudness(p, me) >= WORTH), to = ears.filter((p) => voice.state(p.id) !== 'connected');
  if (to.length > MAX_TARGETS) net.sound(packAll(ears.filter((p) => !to.includes(p)).map((p) => p.id), bytes));
  else if (to.length) net.sound(pack(to.map((p) => p.id), bytes));
});
const touch = matchMedia('(pointer: coarse)').matches;
const canvas = $<HTMLCanvasElement>('#game');
const ctx = canvas.getContext('2d') as Ctx;

/* ---------- the view from behind: loaded while the title screen shows, the map from above is there until then ---------- */
let solid: View3D | null = null, wantSolid = true, loadingSolid = false;
const deep = () => (wantSolid ? solid : null);
async function loadSolid(tries = 0) {
  if (solid || loadingSolid) return;
  loadingSolid = true;
  const note = $('#loading'); note.hidden = false;
  try {
    const { View3D } = await import('./three/view.js');
    const gl = $<HTMLCanvasElement>('#world');
    solid = await View3D.create(world, gl, touch || (navigator.hardwareConcurrency || 8) <= 4, (p) => { note.textContent = `Building Kočani… ${Math.round(p * 100)}%`; });
    solid.dist = back;
    gl.hidden = !wantSolid;
    if (me.seat !== null) faceTable(); else if (playing && !navigator.webdriver) solid.behind([0, -Math.PI / 2, Math.PI / 2, Math.PI][me.dir]);
  } catch (e) {
    console.warn('3D', e);
    if (tries < 1) { loadingSolid = false; await new Promise((ok) => setTimeout(ok, 1500)); return loadSolid(tries + 1); }
    wantSolid = false;
    if (playing) toast('This device cannot show the 3D view, so here is the map');
  }
  loadingSolid = false; note.hidden = true;
}
function toggleView() {
  wantSolid = !wantSolid; save(); stopWalking(); drawHotbar();
  $('#world').hidden = !wantSolid || !solid;
  toast(wantSolid ? 'Behind your shoulder' : 'From above');
  if (wantSolid) void loadSolid(); else ctx.clearRect(0, 0, canvas.width, canvas.height);
}
/** Sitting down: look over your own shoulder at the table. */
function faceTable() { if (solid && me.table !== null && !navigator.webdriver) solid.behind([0, -Math.PI / 2, Math.PI / 2, Math.PI][world.tables[me.table].seats[me.seat ?? 0].dir]); }

/* ---------- state ---------- */

interface Body extends Player { track: Track; body: Motion; talking: boolean; bubble?: string; bubbleUntil: number; /** when the laptop was last opened or closed */ lidAt: number; yellUntil: number }
const others = new Map<string, Body>(); // everyone, including me once welcomed
let myId = '';
const me = { name: '', look: randomLook() as Look, x: SPAWN.x, y: SPAWN.y, dir: 0 as Dir, moving: false, vx: 0, vy: 0, table: null as number | null, seat: null as number | null, mic: false, near: false, drink: null as number | null, laptop: false, bank: false, car: null as number | null, carSeat: null as number | null };
const waiter = new Waiter(world);
const regulars = new Regulars(world);
/** Every car in town. Other people's cars play back slightly late, like their walking. */
type CarView = Car & { seen: { t: number; x: number; y: number; a: number }[] };
const cars = new Map<number, CarView>(parkedCars().map((c) => [c.id, { ...c, seen: [] }]));
const radio = new Radio(() => sound.context, () => { drawHotbar(); drawStations(); });
let tuned: Tuned = { s: 0, at: 0 }, music = true;
const fromDog = (): [number, number] => [Math.max(0, 1 - Math.hypot(dog.x - me.x, dog.y - me.y) / 11) ** 1.5, (dog.x - me.x) / 9];
const dog = new Dog(world, Date.now(), () => sound.bark(...fromDog()), () => sound.whine(...fromDog()));
let dogNear = false;
const STATION_MAN: Outfit = { look: [2, 3, 1, 4, 2, 0, 0, 0], apron: '#7a4a2a' }, WAITER: Outfit = { look: [1, 0, 0, 6, 1, 0, 0, 0], apron: '#33323c' }, BARTENDER: Outfit = { look: [0, 1, 1, 8, 0, 0, 0, 1], apron: '#2f5a48' };
let playing = false, night = 0, lastInput = Date.now(), hiddenAt = 0;
let near: number | null = null, bar = false;

let back = 3.6; // metres behind your shoulder
/** False while the name still decides between a boy and a girl. */
let bodyPicked = false;
function saved() { try { return JSON.parse(localStorage.getItem('prolet') ?? '{}'); } catch { return {}; } }
{
  const s = saved();
  if (typeof s.name === 'string') me.name = cleanText(s.name, MAX_NAME);
  if (Array.isArray(s.look)) { me.look = cleanLook(s.look); bodyPicked = s.look.length > 7 ? s.picked !== false : isGirl(me.look); }
  else me.look[7] = 0; // until there is a name
  music = s.music !== false;
  if (typeof s.volume === 'number' && s.volume >= 0 && s.volume <= 1) radio.volume = s.volume;
  me.near = s.near === true;
  if (s.view === 'map') wantSolid = false;
  if (s.back > 1 && s.back < 10) back = s.back;
  if (Number.isInteger(s.closer) && Math.abs(s.closer) < 10) renderer.zoom = s.closer;
}
function save() {
  try { localStorage.setItem('prolet', JSON.stringify({ near: me.near, name: me.name, look: me.look, picked: bodyPicked, music, volume: radio.volume, closer: renderer.zoom, view: wantSolid ? '3d' : 'map', back: solid?.dist ?? back })); } catch { /* storage blocked */ }
}
/** One secret per tab: it lets a reconnect continue as the same person. */
const key = (() => {
  let k = '';
  try { k = sessionStorage.getItem('prolet-key') ?? ''; } catch { /* storage blocked */ }
  if (!k) { k = [...crypto.getRandomValues(new Uint8Array(20))].map((b) => b.toString(16).padStart(2, '0')).join(''); try { sessionStorage.setItem('prolet-key', k); } catch { /* fine */ } }
  return k;
})();

/* ---------- network and voice ---------- */

const net = new Net(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/ws`,
  () => ({ t: 'hello', map: MAP, v: 5, key, name: me.name, look: me.look, x: me.x, y: me.y, dir: me.dir, table: me.table, seat: me.seat, mic: me.mic, near: me.near, drink: me.drink, laptop: me.laptop, bank: me.bank, radio: tuned, car: me.car, carSeat: me.carSeat }), onMessage, onStatus, undefined, (data) => {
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
    return !typing() && stations.hidden && voiceMenu.hidden && !ask.open && !me.moving && $('#blocker').hidden && ![...others.values()].some((p) => p.mic && (p.id === myId ? sound.talking('me', now) : loudness(me, p) > 0.1 && sound.talking(p.id, now)));
  },
  () => ({ map: MAP, x: me.x, y: me.y, dir: me.dir, table: me.table, seat: me.seat, drink: me.drink, laptop: me.laptop, bank: me.bank, wantMic, car: me.car, carSeat: me.carSeat }),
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
      if (m.cars) carSteps(m.cars, true);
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
    case 'cars': carSteps(m.c); return;
    case 'chat': {
      say(m.name, m.text);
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
    case 'full':
      if (m.what === 'car') return toast('This car is full');
      toast('Every chair at this table is taken'); if (me.table === null && !me.mic) sound.closeMic();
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
function carSteps(list: CarStep[], jump = false) {
  const now = performance.now();
  for (const [id, x, y, a, v, at] of list) {
    const c = cars.get(id);
    if (!c || (me.car === id && me.carSeat === 0 && !jump)) continue; // my own car goes where I drive it
    Object.assign(c, { x, y, a, v, at });
    if (jump) c.seen = [];
    c.seen.push({ t: now, x, y, a });
    if (c.seen.length > 20) c.seen.shift();
  }
}
/** Where a car is drawn right now. */
function carAt(c: CarView, now: number) {
  if (me.car === c.id && me.carSeat === 0) return c;
  const t = now - 150, q = c.seen;
  while (q.length > 1 && q[1].t <= t) q.shift();
  const [a, b] = q;
  if (!a) return c;
  if (!b || t <= a.t) return a;
  const k = (t - a.t) / (b.t - a.t), turn = ((b.a - a.a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, a: a.a + turn * k };
}
const riders = (car: number) => [...others.values()].filter((p) => (p.id === myId ? me.car : p.car) === car).sort((a, b) => (a.carSeat ?? 0) - (b.carSeat ?? 0));

function upsert(p: Player, quiet = false) {
  const old = others.get(p.id);
  if (p.id === myId) {
    me.drink = p.drink ?? null;
    me.laptop = !!p.laptop;
    me.bank = !!p.bank;
    if ((p.car ?? null) !== me.car || (p.carSeat ?? null) !== me.carSeat) {
      const got = me.car === null;
      me.car = p.car ?? null; me.carSeat = p.carSeat ?? null;
      stopWalking();
      if (me.car === null) { Object.assign(me, { x: p.x, y: p.y, moving: false }); others.get(myId)?.body.place(p.x, p.y); }
      else if (got) toast(me.carSeat !== 0 ? 'You are a passenger. E gets out.' : touch ? 'You drive: push the stick up to go, down to reverse, sideways to steer. The E button gets out.' : 'You drive: W gas, S brake and reverse, A and D steer, Space handbrake, E gets out.');
    }
    if (p.table !== me.table || p.seat !== me.seat) {
      const sat = p.table !== null && me.table === null;
      Object.assign(me, { x: p.x, y: p.y, dir: p.dir, table: p.table, seat: p.seat, moving: false });
      faceTable();
      if (p.table === null) { me.mic &&= p.mic; if (!me.mic) dropMic(); }
      else if (sat) { me.mic = p.mic; applyMic(); }
    }
  } else if (!quiet && !old) gossip('came to town', p.name);
  else if (!quiet && old && p.table !== null && p.table === me.table && old.table !== p.table) info(`${p.name} joined the table`);
  if (!quiet && old && !!old.bank !== !!p.bank) bankNews(p);
  if (!quiet && old && !!old.leash !== !!p.leash) info(p.leash ? `${p.id === myId ? 'You take' : `${p.name} takes`} Serdzho for a walk` : `${p.id === myId ? 'You let' : `${p.name} lets`} Serdzho go`);
  const now = performance.now(), track = old?.track ?? new Track(), body = old?.body ?? new Motion(world, p.x, p.y, p.dir);
  if (!old || old.table !== p.table || old.seat !== p.seat || (old.car ?? null) !== (p.car ?? null) || Math.hypot(old.x - p.x, old.y - p.y) > 6) {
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

/** Everybody at my table, or in my car. */
const mates = () => [...others.values()].filter((p) => p.id !== myId && together(me, p));

/** Direct voice connections: my table always, and the nearest people I can hear as long as one of us has a microphone on. */
const MAX_NEAR = 16, LINGER = 20_000;
const linger = new Map<string, number>();
function syncVoice() {
  const now = performance.now(), table = mates().map((p) => p.id), near: Body[] = [], heard = [...table];
  for (const p of others.values()) {
    if (p.id === myId || together(me, p)) continue;
    const d = apart(me, p), had = (linger.get(p.id) ?? 0) > now;
    if (!townwide(me, p) && d > RANGE + (had ? 3 : 0)) { linger.delete(p.id); continue; }
    heard.push(p.id);
    if (me.mic || p.mic) linger.set(p.id, now + LINGER); // push to talk should not start over every time
    else if (!had) continue;
    near.push(p);
  }
  near.sort((a, b) => apart(me, a) - apart(me, b));
  const ids = [...table, ...near.slice(0, MAX_NEAR).map((p) => p.id)];
  voice.sync(ids);
  sound.keep(heard); // the rest of them reach me through the server
  setLevels(heard);
}
function setLevels(ids: Iterable<string>) {
  for (const id of ids) { const p = others.get(id); if (p && id !== myId) sound.level(id, loudness(me, p)); }
}
let refreshing = 0;
function refreshSoon() { refreshing ||= window.setTimeout(refresh, 120); }

function refresh() {
  clearTimeout(refreshing);
  refreshing = 0;
  syncVoice();
  drawTable();
  drawHotbar();
  drawVoice(); drawTalkNotes();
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
  const t = world.tables[table], here: { name: string; look: Look }[] = [...[...others.values()].filter((p) => p.table === table), ...regulars.list.filter((r) => r.table === table)];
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
  net.send({ t: 'sit', table: asking, mic });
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

const audience = () => (me.near ? 'People around you' : 'Everyone in town');
/** The microphone button: who I talk with, and the microphone itself. */
const voiceMenu = $('#voice');
const VOICE: [string, () => string, () => string, () => boolean, () => void][] = [
  ['#v-all', () => 'Everyone in town', () => 'Hear and talk to all, wherever they are', () => !me.near, () => setNear(false)],
  ['#v-near', () => 'People around me', () => 'Louder when closer, silent far away', () => me.near, () => setNear(true)],
  ['#v-mic', () => (me.mic ? 'Turn my mic off' : 'Turn my mic on'), () => (me.mic ? 'You keep hearing the others' : 'Nobody hears you now'), () => false, () => void toggleMic()],
];
function drawVoice() {
  $('#voice-now').textContent = me.mic ? `Your mic is on. ${audience()} can hear you.` : 'Your mic is off.';
  for (const [sel, name, more, on] of VOICE) { const b = $(sel); b.querySelector('b')!.textContent = name(); b.querySelector('small')!.textContent = more(); if (sel !== '#v-mic') b.setAttribute('aria-pressed', String(on())); }
}
function toggleVoice() { if (voiceMenu.hidden) { stopWalking(); if (sheet) showSheet(false); stations.hidden = true; drawVoice(); } voiceMenu.hidden = !voiceMenu.hidden; }
function pickVoice(i: number) { voiceMenu.hidden = true; VOICE[i][4](); }
function setNear(near: boolean) {
  if (near === me.near) return;
  me.near = near; save();
  net.send({ t: 'reach', near });
  toast(near ? 'You talk with the people around you' : 'You talk with everyone in town');
  refresh();
}
VOICE.forEach(([sel], i) => $(sel).addEventListener('click', () => { $(sel).blur(); pickVoice(i); }));
$('#voice-close').addEventListener('click', () => { voiceMenu.hidden = true; });
function drawTalkNotes() {
  $('#ask-note').textContent = me.near ? 'People walking by can hear your table too.' : 'Everyone in town can hear you.';
  $('#mic-note').textContent = `Your mic is on when you enter, and ${me.near ? 'people near you' : 'everyone in town'} can hear you. ${touch ? 'The mic button' : 'M'} turns it off.`;
}

let toldNear = false;
function setMic(on: boolean) {
  me.mic = on;
  applyMic();
  net.send({ t: 'mic', on });
  if (on && me.table === null && !toldNear) { toldNear = true; toast(`Your mic is on. ${audience()} can hear you.${touch ? '' : ' M turns it off.'}`); }
  refresh();
}

let micBusy = false;
/** The microphone is on from the start, until somebody switches theirs off. */
let wantMic = true;
async function defaultMic() {
  if (!wantMic || me.mic || micBusy) return;
  micBusy = true;
  const ok = await getMic();
  micBusy = false;
  if (!ok || me.mic) return;
  if (playing && wantMic) setMic(true); else dropMic();
}
async function toggleMic() {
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
/** The coffee kiosk in the park uses the same menu, without the cold drinks. */
let kiosk = false;
function openKiosk() { stopWalking(); kiosk = true; }
function drawMenu() {
  $('#menu-title').textContent = kiosk ? 'Кафе станица' : 'Waiter';
  menu.querySelector('p')!.textContent = kiosk ? `Hi ${me.name}! Something hot to go?` : `Hi ${me.name}! What will you drink?`;
  $('#menu-face').replaceChildren(face(kiosk ? STATION_MAN : WAITER));
  menu.querySelectorAll<HTMLElement>('#menu-list .btn').forEach((b, i) => { b.hidden = kiosk && i >= TO_GO && i < DRINKS.length; });
}
function order(i: number) {
  if (menu.hidden) return;
  if (kiosk) {
    kiosk = false; menu.hidden = true;
    if (i >= TO_GO) return;
    net.send({ t: 'takeaway', drink: i });
    return info(`Кафе станица: one ${DRINKS[i].toLowerCase()} to go`);
  }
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

/* ---------- Emil's power bank ---------- */

/** What B does now: take it, give it back, wait for somebody else, or nothing. */
type BankUse = 'take' | 'give' | 'busy' | null;
let bankUse: BankUse = null, toldBank = false;
function findBank(): BankUse {
  if (me.bank) return 'give';
  if (isOwner(me)) return me.laptop ? 'take' : null;
  const rest = [...others.values()].filter((p) => p.id !== myId);
  if (!rest.some((p) => isOwner(p) && inReach(me, p))) return null;
  return rest.some((p) => p.bank) ? 'busy' : 'take';
}
function toggleBank() {
  if (bankUse === 'busy') { const p = [...others.values()].find((q) => q.bank); return toast(p && isOwner(p) ? `${OWNER} is charging a laptop with it` : `${p?.name ?? 'Somebody'} has the power bank now`); }
  if (bankUse) return net.send({ t: 'bank', on: bankUse === 'take' });
  toast(isOwner(me) ? 'Open your laptop first, then plug in the power bank' : `Find ${OWNER} to borrow the power bank`);
}
function bankLabel() {
  if (isOwner(me)) return me.bank ? 'Unplug the power bank' : 'Charge your laptop';
  return me.bank ? 'Give the power bank back' : bankUse === 'busy' ? 'Power bank: taken' : `Borrow ${OWNER}'s ${BANK}`;
}
function bankNews(p: Player) {
  const mine = p.id === myId, who = mine ? 'You' : p.name;
  if (isOwner(p)) info(p.bank ? `${who} plugged the ${BANK} into ${mine ? 'your' : 'a'} laptop` : `${who} unplugged the power bank`);
  else info(p.bank ? `${who} borrowed ${OWNER}'s ${BANK}` : `${OWNER} has the power bank back from ${mine ? 'you' : p.name}`);
}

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
/* Only this player's own loudness: the station is shared, the volume is not */
$('#version').textContent = VERSION;
const volume = $<HTMLInputElement>('#volume');
function drawVolume() { volume.value = String(Math.round(radio.volume * 100)); $('#volume-val').textContent = `${volume.value}%`; }
volume.addEventListener('input', () => { radio.volume = Number(volume.value) / 100; drawVolume(); });
volume.addEventListener('change', save);
volume.addEventListener('pointerup', () => volume.blur()); // keys walk and choose stations again
drawVolume();
function drawStations() {
  $('#stations-now').textContent = !music ? 'Your radio is off. Press R to hear it.' : radio.state === 'silent' ? `${STATIONS[tuned.s].name} is not answering. Try another one?` : 'What shall we listen to?';
  stations.querySelectorAll('#stations-list .btn').forEach((b, i) => b.setAttribute('aria-pressed', String(i === tuned.s)));
}
function openStations() { stopWalking(); voiceMenu.hidden = true; drawStations(); stations.hidden = false; }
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
const sheets = ['#table-panel', '#menu', '#stations', '#voice'].map((s) => $(s));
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
  $('#t-mic').textContent = me.mic ? 'Mic off' : 'Mic on';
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
const say = (name: string, text: string) => line('all', `<${name}> ${text}`);
const info = (text: string) => line('info', text);

function openChat() {
  if (sheet) showSheet(false);
  stopWalking();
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
  if (text) net.send({ t: 'chat', scope: 'all', text });
  closeChat();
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

const eyeIcon = sprite(16, 16, (r) => { r(3, 4, 10, 8, '#1c1420'); r(1, 6, 14, 4, '#1c1420'); r(4, 5, 8, 6, '#fdf8ea'); r(2, 7, 12, 2, '#fdf8ea'); r(6, 5, 4, 6, '#4a90c0'); r(7, 6, 2, 3, '#1c1420'); });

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
  icon('#s-bank', bankIcon());
  $('#s-bank').hidden = bankUse === null;
  $('#s-bank').classList.toggle('on', me.bank);
  $('#s-bank').classList.toggle('idle', bankUse === 'busy');
  $('#s-bank').setAttribute('aria-pressed', String(me.bank));
  icon('#s-link', linkIcon);
  icon('#s-view', eyeIcon);
  $('#s-view').classList.toggle('on', wantSolid);
  icon('#s-radio', noteIcon(music));
  $('#s-radio').classList.toggle('idle', !music);
  $('#s-radio').setAttribute('aria-pressed', String(music));
  $('#s-mic').classList.toggle('on', me.mic);
  $('#s-table').classList.toggle('on', !!use);
  $('#s-table').classList.toggle('idle', !use);
  $('#s-chat').classList.toggle('on', !chatForm.hidden);
}

/* ---------- E: use whatever is closest ---------- */

/** What E (or the E button) does here, and where its hint floats. Add new things to this list. */
interface Use { label: string; tap: string; x: number; y: number; hint: boolean; run: () => void }
let use: Use | null = null;
function usable(): Use | null {
  if (me.car !== null) {
    const c = cars.get(me.car);
    return { label: 'Get out', tap: 'Tap E to get out', x: me.x, y: me.y - 1.6, hint: !!c && c.v === 0, run: () => net.send({ t: 'alight' }) };
  }
  if (me.table !== null) return { label: 'Leave table', tap: '', x: me.x, y: me.y, hint: false, run: stand };
  const holding = !!others.get(myId)?.leash, far = Math.hypot(dog.x - me.x, dog.y - me.y);
  const canLeash = !holding && !dog.sad && far < 2.2 && ![...others.values()].some((p) => p.leash);
  const serdzho: Use = { label: 'Take Serdzho on the leash', tap: 'Tap E to walk Serdzho', x: dog.x, y: dog.y - 1.2, hint: true, run: () => net.send({ t: 'leash', on: true }) };
  // He is always around the tables, so there the closer of the two counts
  if (canLeash && near !== null) { const t = world.tables[near]; if (far < Math.hypot(t.x + t.w / 2 - me.x, t.y + 0.5 - me.y)) return serdzho; }
  if (near !== null) { const t = world.tables[near]; return { label: 'Join table', tap: 'Tap the table to join', x: t.x + t.w / 2, y: t.y, hint: true, run: () => openAsk(t.id) }; }
  if (bar) return { label: 'Change the music', tap: 'Tap the bar to change the music', x: me.x, y: me.y - 1.15, hint: true, run: () => { if (stations.hidden) openStations(); else stations.hidden = true; } };
  if (atStation(me.x, me.y)) return { label: 'Get a coffee to go', tap: 'Tap E for a coffee to go', x: STATION.x, y: STATION.y - 0.6, hint: true, run: openKiosk };
  if (canLeash) return serdzho;
  const c = nearCar();
  if (c) {
    const free = !riders(c.id).some((p) => p.carSeat === 0);
    return { label: free ? 'Drive' : 'Get in', tap: free ? 'Tap the car to drive' : 'Tap the car to get in', x: c.x, y: c.y - 1.4, hint: true, run: () => net.send({ t: 'board', c: c.id }) };
  }
  if (holding) return { label: 'Let Serdzho go', tap: '', x: me.x, y: me.y, hint: false, run: () => net.send({ t: 'leash', on: false }) };
  return null;
}
function nearCar() {
  let best: CarView | null = null, d = REACH;
  for (const c of cars.values()) { const e = Math.hypot(c.x - me.x, c.y - me.y); if (e < d && inCar(c, me.x, me.y, 1.3)) { best = c; d = e; } }
  return best;
}
function tableAction() {
  const u = usable();
  if (u) u.run(); else toast('Nothing to use here. Walk up to a table, a car or the coffee kiosk.');
}
async function invite() {
  try { await navigator.clipboard.writeText(location.origin); toast('Invite link copied'); } catch { toast(location.origin); }
}
const actions: [string, string, () => void][] = [
  ['#s-mic', 'Microphone', toggleVoice], ['#s-table', 'Use', () => { if (phone.matches && me.table !== null) showSheet(!sheet); else tableAction(); }],
  ['#s-chat', 'Chat', () => (chatForm.hidden ? openChat() : closeChat())], ['#s-link', 'Copy invite link', () => void invite()],
  ['#s-radio', 'Radio', toggleMusic], ['#s-view', 'Change the view', toggleView], ['#s-laptop', 'Laptop', toggleLaptop], ['#s-bank', 'Power bank', toggleBank], ['#s-yell', 'Yell at Serdzho', yell],
];
for (const [sel, name, run] of actions) {
  const b = $(sel);
  b.addEventListener('click', () => { b.blur(); run(); });
  b.addEventListener('pointerenter', () => { $('#slot-name').textContent = sel === '#s-table' ? use?.label ?? 'Use' : sel === '#s-laptop' ? (me.laptop ? 'Put the laptop away' : 'Put your laptop on the table') : sel === '#s-bank' ? bankLabel() : sel === '#s-table' && bar ? 'Change the music' : sel === '#s-radio' ? `Radio: ${!music ? 'off' : radio.state === 'silent' ? `${STATIONS[tuned.s].name}, no signal` : STATIONS[tuned.s].name}` : name; });
  b.addEventListener('pointerleave', () => { $('#slot-name').textContent = ''; });
}
$('#t-mic').addEventListener('click', () => { $('#t-mic').blur(); void toggleMic(); });
$('#talk').addEventListener('click', () => { $('#talk').blur(); toggleVoice(); });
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
  for (const r of regulars.list) dot(r.body.x, r.body.y, '#9fe3ff');
  dot(me.x, me.y, '#ffe57a');
}

/* ---------- input ---------- */

const held = new Set<string>();
const MOVES: Record<string, [number, number]> = {
  KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
};
/** In the view from behind, these two look around. */
const TURNS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 };
let stick: { id: number; x: number; y: number; dx: number; dy: number } | null = null;

/** A mouse or finger that looks around, until it turns out to be a click. */
let gaze: { id: number; x: number; y: number; far: number; at: number } | null = null, lookedAt = -1e9;
function stopWalking() { held.clear(); stick = null; gaze = null; $('#stick').hidden = true; }
const typing = () => document.activeElement instanceof HTMLInputElement;

window.addEventListener('keydown', (e) => {
  lastInput = Date.now();
  if (!playing || e.ctrlKey || e.metaKey || e.altKey) return;
  if (typing()) { if (e.code === 'Escape') closeChat(); return; }
  if (ask.open && MOVES[e.code] && !e.repeat) ask.close(); // walking on means: not now
  if (ask.open || !$('#blocker').hidden) return;
  if (!menu.hidden && /^Digit[1-9]$/.test(e.code)) return order(Number(e.code.slice(5)) - 1);
  if (kiosk && e.code === 'Escape') { kiosk = false; return; }
  if (e.code === 'Space' && me.car !== null) { e.preventDefault(); held.add('Space'); return; }
  if (!voiceMenu.hidden) { if (/^Digit[1-3]$/.test(e.code)) return pickVoice(Number(e.code.slice(5)) - 1); if (e.code === 'Escape') { voiceMenu.hidden = true; return; } }
  if (!stations.hidden) { if (/^Digit[1-8]$/.test(e.code)) return choose(Number(e.code.slice(5)) - 1); if (e.code === 'Escape') { stations.hidden = true; return; } }
  if (/^(Equal|NumpadAdd)$/.test(e.code)) return zoomBy(1);
  if (/^(Minus|NumpadSubtract)$/.test(e.code)) return zoomBy(-1);
  // Physical keys, so WASD also works with a Macedonian layout
  if (MOVES[e.code]) {
    e.preventDefault();
    if (me.table !== null && !(deep() && TURNS[e.code])) { if (!e.repeat) toast('Press E to leave the table'); return; }
    if (me.car !== null && me.carSeat !== 0 && !(deep() && TURNS[e.code])) { if (!e.repeat) toast('Only the driver steers. E gets out.'); return; }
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
  if (e.code === 'KeyB') toggleBank();
  if (e.code === 'KeyV') toggleView();
  if (e.code === 'Enter' || e.code === 'KeyT') { e.preventDefault(); openChat(); }
});
window.addEventListener('keyup', (e) => { held.delete(e.code); if (e.code.startsWith('Shift')) held.delete('Shift'); });
window.addEventListener('blur', () => { fingers.clear(); pinch = null; stopWalking(); });

function zoomBy(step: number) {
  const v = deep(); if (v) { v.zoom(step > 0 ? 0.87 : 1.15); return save(); }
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
    if (fingers.size === 2 && !(deep() && (stick || gaze))) { stopWalking(); pinch = { apart: Math.max(20, spread()), size: renderer.fit(canvas.width, canvas.height) + renderer.zoom }; }
    if (fingers.size > 1 && (pinch || !deep())) return;
  }
  if (deep()) {
    canvas.setPointerCapture(e.pointerId);
    // Left thumb walks, right thumb looks around; a mouse only looks
    if (e.pointerType !== 'mouse' && e.clientX < innerWidth * 0.45 && me.table === null && !stick) return startStick(e);
    gaze ??= { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0, at: performance.now() };
    return;
  }
  if (me.table !== null) return;
  const [vx, vy] = view;
  if (tap((e.clientX * dpr) / renderer.scale / TILE + vx, (e.clientY * dpr) / renderer.scale / TILE + vy, 0.8)) return;
  if (e.pointerType === 'mouse') return;
  canvas.setPointerCapture(e.pointerId);
  startStick(e);
});
/** Click a nearby car to get in, a table to join it, or the bar to change the music. lift: how much higher than the ground things are drawn. */
function tap(x: number, y: number, lift = 0) {
  if (me.table !== null || me.car !== null) return false;
  const c = nearCar();
  if (c && inCar(c, x, y + lift, 0.6)) { net.send({ t: 'board', c: c.id }); return true; }
  if (bar && x > COUNTER.x0 && x < COUNTER.x1 + 1 && y > COUNTER.y0 - 1.5 && y < COUNTER.y1 + 1) { openStations(); return true; }
  if (near !== null) {
    const t = world.tables[near];
    if (x > t.x - 1 && x < t.x + t.w + 1 && y > t.y - 2.2 && y < t.y + 2.2) { openAsk(near); return true; }
  }
  return false;
}
function startStick(e: PointerEvent) {
  stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
  Object.assign($('#stick').style, { left: `${e.clientX}px`, top: `${e.clientY}px` });
  $('#stick i').style.transform = '';
  $('#stick').hidden = false;
}
canvas.addEventListener('pointermove', (e) => {
  if (fingers.has(e.pointerId)) fingers.set(e.pointerId, [e.clientX, e.clientY]);
  if (pinch) return zoomBy(Math.round((pinch.size * spread()) / pinch.apart) - renderer.fit(canvas.width, canvas.height) - renderer.zoom);
  if (gaze?.id === e.pointerId && solid) {
    const dx = e.clientX - gaze.x, dy = e.clientY - gaze.y, k = e.pointerType === 'mouse' ? 0.0042 : 0.0068;
    gaze.x = e.clientX; gaze.y = e.clientY; gaze.far += Math.abs(dx) + Math.abs(dy);
    if (gaze.far > 5) { solid.turn(dx * k, dy * k); lookedAt = performance.now(); canvas.style.cursor = 'grabbing'; }
    return;
  }
  if (stick?.id !== e.pointerId) return;
  const dx = e.clientX - stick.x, dy = e.clientY - stick.y, d = Math.hypot(dx, dy), k = d > 50 ? 50 / d : 1;
  stick.dx = d < 10 ? 0 : (dx * k) / 50;
  stick.dy = d < 10 ? 0 : (dy * k) / 50;
  $('#stick i').style.transform = `translate(${dx * k}px, ${dy * k}px)`;
});
for (const ev of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(ev, (e) => { fingers.delete(e.pointerId); if (fingers.size < 2) pinch = null;
  if (gaze?.id === e.pointerId) {
    if (gaze.far <= 8 && ev === 'pointerup' && performance.now() - gaze.at < 500) { const p = solid?.pick(e.clientX, e.clientY); if (p) tap(...p); }
    gaze = null; canvas.style.cursor = '';
  }
  if (stick?.id === e.pointerId) { const g = gaze; stopWalking(); gaze = g; } });

/* ---------- loop ---------- */

let dpr = 1, view = [0, 0], last = performance.now(), sentAt = 0, sentMoving = false, slowAt = 0, placeName = '';

function resize() {
  dpr = Math.min(3, window.devicePixelRatio || 1);
  canvas.width = Math.round(canvas.clientWidth * dpr);
  canvas.height = Math.round(canvas.clientHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

/** The camera stays behind the car, unless you just looked around; a passenger can turn it with the arrows. */
function behindCar(a: number, dt: number, now: number) {
  const v = deep();
  if (!v) return;
  if (me.carSeat !== 0) for (const k of held) if (TURNS[k]) { v.turn(TURNS[k] * dt * 2.1, 0); lookedAt = now; }
  if (now - lookedAt > 1500) v.chase(a, dt);
}
let carSentAt = 0, carSentV = 0;
/** At the wheel: the car moves here and the server is told; as a passenger: ride along. */
function ride(dt: number, now: number) {
  me.moving = false; me.vx = me.vy = 0;
  const c = cars.get(me.car!);
  if (!c) return;
  if (me.carSeat !== 0) { const at = carAt(c, now); me.x = at.x; me.y = at.y; behindCar(at.a, dt, now); return; }
  let gas = -(stick?.dy ?? 0), steer = stick?.dx ?? 0;
  for (const k of held) if (MOVES[k]) { steer += MOVES[k][0]; gas -= MOVES[k][1]; }
  gas = Math.max(-1, Math.min(1, gas)); steer = Math.max(-1, Math.min(1, steer));
  const a = c.a;
  drive(c, dt, gas, steer, held.has('Space'));
  const nx = c.x + Math.sin(c.a) * c.v * dt, ny = c.y - Math.cos(c.a) * c.v * dt;
  if (crashes(world, cars.values(), c.id, nx, ny, c.a)) {
    if (Math.abs(c.v) > 5) toast('Bump!');
    c.a = a; c.v *= -0.25;
  } else { c.x = nx; c.y = ny; }
  me.x = c.x; me.y = c.y;
  behindCar(c.a, dt, now);
  if ((c.v !== 0 && now - carSentAt > 70) || (c.v === 0 && carSentV !== 0)) {
    carSentAt = now; carSentV = c.v;
    net.send({ t: 'drive', c: c.id, x: c.x, y: c.y, a: c.a, v: c.v });
  }
}
/** Walls, and parked cars unless I am standing inside one already. */
function solidFor(x: number, y: number) {
  if (blocked(world, x, y)) return true;
  for (const c of cars.values()) if (Math.abs(c.x - x) < 3 && Math.abs(c.y - y) < 3 && inCar(c, x, y, 0.25) && !inCar(c, me.x, me.y, 0.25)) return true;
  return false;
}

function walk(dt: number, now: number, body?: Motion) {
  if (me.car !== null) return ride(dt, now);
  let dx = stick?.dx ?? 0, dy = stick?.dy ?? 0;
  const v = deep();
  for (const k of held) if (MOVES[k] && !(v && TURNS[k])) { dx += MOVES[k][0]; dy += MOVES[k][1]; }
  if (v) [dx, dy] = v.steer(dx, dy);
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
    if (!solidFor(nx, me.y)) me.x = nx; else me.vx = 0;
    if (!solidFor(me.x, ny)) me.y = ny; else me.vy = 0;
    if (speed) me.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 2 : 1) : dy > 0 ? 0 : 3;
  } else me.vx = me.vy = 0;
  if (v) {
    for (const k of held) if (TURNS[k]) { v.turn(TURNS[k] * dt * 2.1, 0); lookedAt = now; }
    // The camera swings behind you by itself, unless you just looked around
    if (me.moving && now - lookedAt > 1200 && !navigator.webdriver) v.follow(me.vx, me.vy, dt);
  }
  if ((me.moving && now - sentAt > 90) || me.moving !== sentMoving) {
    sentAt = now; sentMoving = me.moving;
    if (me.table === null) net.send({ t: 'move', x: me.x, y: me.y, d: me.dir, m: me.moving });
  }
}

let nearBy = Infinity; // metres to that table
function findNear() {
  if (me.table !== null || me.car !== null) return null;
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
  lift += ((!menu.hidden || !stations.hidden || !voiceMenu.hidden || sheet ? 1 : 0) - lift) * (1 - Math.exp(-dt * 6));

  if (playing) {
    const mine = others.get(myId)?.body, clock = Date.now();
    walk(dt, now, mine);
    const b = me.table === null && me.car === null && !mine?.busy && atBar(me.x, me.y), n = mine?.busy || b ? null : findNear();
    if (n !== near || b !== bar) { near = n; bar = b; if (!b) stations.hidden = true; drawHotbar(); }
    // Stop beside a table and it asks by itself
    if (me.table === null && !mine?.busy && n !== passed) passed = null;
    stillFor = n !== null && n !== passed && nearBy < 1.5 && !me.moving && !held.size && !stick && !typing() && !ask.open && $('#blocker').hidden ? stillFor + dt : 0;
    if (stillFor > 0.4) { stillFor = 0; openAsk(n!, true); }
    for (const p of others.values()) {
      if (p.id === myId) Object.assign(p, { x: me.x, y: me.y, dir: me.dir, moving: me.moving, mic: me.mic, table: me.table, car: me.car, carSeat: me.carSeat });
      else if (p.car != null) { const c = cars.get(p.car); if (c) { const at = carAt(c, now); p.x = at.x; p.y = at.y; p.track.reset(at.x, at.y, now); } /* heard from where the car is */ }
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
      if (p.car != null) continue; // inside, behind the glass
      const togo = p.table === null && p.drink !== null && p.drink >= 0 ? p.drink : null;
      actors.push({
        id: p.id, name: p.name, outfit: { look: p.look }, x: b.x, y: b.y, anim, frame, heading: b.heading, angle: b.angle, phase: b.phase, down: b.down, blink: blinking(p.id, clock),
        seat: b.seated && p.table !== null ? { table: p.table, dir: world.tables[p.table].seats[p.seat ?? 0].dir } : null,
        atTable: p.table !== null || p.mic, mic: p.mic, bank: p.bank, muted: muted.has(p.id), talking: p.talking, bubble: p.bubble,
        laptop: seated ? lid : null, cup: sip === null ? served : null, holds: sip !== null ? { drink: served!, tray: false } : togo !== null ? { drink: togo, tray: false } : null,
      });
    }
    if (mine) { camX = mine.x; camY = mine.y; }
    regulars.update(dt, now, clock, new Set([...others.values()].filter((p) => p.table !== null).map((p) => `${p.table}:${p.seat}`)));
    for (const r of regulars.list) {
      const b = r.body, seated = b.down >= 1 && r.table !== null, served = seated ? waiter.served.get(r.id) ?? null : null;
      let { anim, frame } = b.pose(now), sip = null as number | null;
      if (seated && r.bubble) { anim = 'talk'; frame = Math.floor(now / 340) % 4; }
      else if (served !== null && (sip = sipping(r.id, clock)) !== null) { anim = 'sip'; frame = sip; }
      actors.push({
        id: r.id, name: r.name, outfit: { look: r.look }, x: b.x, y: b.y, anim, frame, heading: b.heading, angle: b.angle, phase: b.phase, down: b.down, blink: blinking(r.id, clock),
        seat: b.seated && r.table !== null ? { table: r.table, dir: world.tables[r.table].seats[r.seat ?? 0].dir } : null,
        atTable: false, mic: false, talking: false, bubble: r.bubble, cup: sip === null ? served : null, holds: sip === null ? null : { drink: served!, tray: false },
      });
    }
    const seated = [...others.values()].filter((p) => p.table !== null && p.body.down >= 1);
    const walker = [...others.values()].find((p) => p.leash && p.car == null);
    dog.leash(walker ? { x: walker.body.x, y: walker.body.y } : null);
    // He begs from the regulars only while no real guest is sitting
    dog.update(dt, now, clock, seated.length ? seated.map((p) => ({ id: p.id, table: p.table!, x: p.x, y: p.y })) : regulars.list.filter((r) => r.table !== null && r.body.down >= 1).map((r) => ({ id: r.id, table: r.table!, x: r.body.x, y: r.body.y })));
    const bankNow = mine ? findBank() : null;
    if (bankNow !== bankUse) {
      bankUse = bankNow; drawHotbar();
      if (bankNow === 'take' && !toldBank) { toldBank = true; toast(`${isOwner(me) ? 'Charge your laptop with your' : `${OWNER} lends a`} ${BANK}. ${touch ? 'Tap the battery.' : 'Press B.'}`); }
    }
    const close = !!mine && !dog.sad && Math.hypot(dog.x - mine.x, dog.y - mine.y) < 2.8;
    if (close !== dogNear) { dogNear = close; $('#s-yell').hidden = !close; }
    waiter.update(dt, now, [...[...others.values()].filter((p) => p.table === null || p.body.down >= 1).map((p) => ({ id: p.id, name: p.name, table: p.table, x: p.x, y: p.y, drink: p.drink })), ...regulars.list.filter((r) => r.table === null || r.body.down >= 1).map((r) => ({ id: r.id, name: r.name, table: r.table, x: r.body.x, y: r.body.y, drink: r.table === null ? null : r.drink, regular: true }))], myId);
    const staff = { seat: null, atTable: false, mic: false, talking: false, npc: true }, j = waiter.bartender;
    actors.push({ ...staff, id: 'waiter', name: 'Waiter', outfit: WAITER, x: waiter.x, y: waiter.y, ...waiter.pose(now), heading: waiter.body.heading, phase: waiter.body.phase, blink: blinking('waiter', clock), bubble: waiter.bubble, holds: waiter.carry === null ? null : { drink: waiter.carry, tray: true } });
    actors.push({ ...staff, id: 'bartender', name: 'Bartender', outfit: BARTENDER, x: j.x, y: j.y, ...j.pose(now, now), heading: j.heading, blink: blinking('bartender', clock), bubble: j.bubble, holds: j.holding === null ? null : { drink: j.holding, tray: false } });
    if (kiosk && !atStation(me.x, me.y, 1)) kiosk = false;
    const wanted = kiosk || (me.table !== null && waiter.asking(myId));
    if (menu.hidden === wanted) {
      menu.hidden = !wanted;
      if (wanted && sheet) showSheet(false);
      if (wanted) drawMenu();
    }
    use = usable();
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
  const picture = deep() ?? renderer;
  if (picture === renderer) camY += (lift * h * 0.17) / renderer.scale / TILE;
  picture.draw(ctx, w, h, {
    dog: playing ? { x: dog.x, y: dog.y, heading: dog.heading, bubble: dog.bubble, hint: dogNear && !touch && !dog.leashed ? '[Y] Yell' : undefined, ...dog.pose(now) } : null,
    leash: playing && dog.leashed ? (() => { const w = [...others.values()].find((p) => p.leash); return w ? { x: w.body.x, y: w.body.y, dx: dog.x, dy: dog.y } : null; })() : null,
    actors, me: playing ? myId : null, camX, camY, time: now, night,
    ready: playing && waiter.bartender.ready !== null ? { drink: waiter.bartender.ready, ...READY } : null,
    hint: !playing || ask.open || !use || !use.hint || !menu.hidden || !stations.hidden || !voiceMenu.hidden ? null : { x: use.x, y: use.y, label: touch ? use.tap : `[E] ${use.label}` },
    cars: [...cars.values()].map((c) => {
      const at = carAt(c, now), in_ = playing ? riders(c.id) : [];
      return { id: c.id, x: at.x, y: at.y, a: at.a, color: c.color, names: in_.map((p) => p.name).join(', '), mine: c.id === me.car, talking: in_.some((p) => p.talking), lights: in_.some((p) => (p.id === myId ? me.carSeat : p.carSeat) === 0) };
    }),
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
  Object.assign(me, { table: null, seat: null, mic: false, drink: null, laptop: false, bank: false, car: null, carSeat: null });
  kiosk = false;
  bankUse = null; $('#s-bank').hidden = true;
  dogNear = false; $('#s-yell').hidden = true;
  menu.hidden = true;
  if (blocked(world, me.x, me.y)) Object.assign(me, SPAWN);
  others.clear();
  voice.sync([]);
  drawTable();
}

const updateNight = () => { night = nightAt(new Date()); };
updateNight();
drawTalkNotes();
/** Ask for the microphone right away, so the browser's question comes before anything else. */
void (async () => {
  try {
    if ((await navigator.permissions?.query({ name: 'microphone' as PermissionName }))?.state === 'granted') return;
  } catch { /* not every browser can tell */ }
  try { (await navigator.mediaDevices.getUserMedia({ audio: true })).getTracks().forEach((t) => t.stop()); } catch { /* asked again, with an explanation, on entering */ }
})();
setInterval(updateNight, 60_000);

window.addEventListener('pagehide', () => { if (playing && !updater.leaving) net.stop(true); });
window.addEventListener('pageshow', (e) => { if (e.persisted && playing) { leaveLocally(); net.start(); } });

/* ---------- join screen ---------- */

const nameInput = $<HTMLInputElement>('#name');
nameInput.value = nameInput.value || me.name;
$<HTMLButtonElement>('#enter').disabled = false;
$('#enter').textContent = 'Enter Kočani';

const LABELS = ['Skin', 'Hair', 'Hair color', 'Shirt', 'Pants', 'Beard', 'Glasses', 'Body'];
const rows = [7, 0, 1, 2, 3, 4, 5, 6].map((i) => {
  const label = LABELS[i];
  const row = document.createElement('div');
  row.className = 'look';
  const text = document.createElement('span');
  const button = (sym: string, step: number, name: string) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'btn'; b.textContent = sym; b.setAttribute('aria-label', `${name} ${label.toLowerCase()}`);
    b.addEventListener('click', () => { me.look[i] = (me.look[i] + step + LOOK_SIZES[i]) % LOOK_SIZES[i]; me.look = cleanLook(me.look); if (i === 7) bodyPicked = true; drawPreview(); });
    return b;
  };
  row.append(button('<', -1, 'Previous'), text, button('>', 1, 'Next'));
  $('#looks').append(row);
  return () => { row.hidden = isPig(me.look) ? [0, 1, 2, 5, 6].includes(i) : i === 5 && isGirl(me.look); text.textContent = i === 7 ? BODIES[me.look[7]] : i === 1 ? HAIR_STYLES[me.look[1]] : i > 4 ? `${label}: ${me.look[i] ? 'yes' : 'no'}` : label; };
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
$('#random').addEventListener('click', () => { me.look = randomLook(); byName = null; bodyFromName(); drawPreview(); });

/** The look from before the name changed the body, to go back to when it is typed on (Bojana, then Bojanko). */
let byName: Look | null = null;
function bodyFromName(typed = false) {
  if (bodyPicked) return;
  const want = pigName(nameInput.value) ? PIG : girlName(nameInput.value) ? 1 : 0, now = isGirl(me.look) ? 1 : me.look[7];
  if (want === now || (!want && !typed)) return;
  const [, hair, , , , beard] = (byName ??= [...me.look]);
  me.look[1] = hair; me.look[5] = beard; me.look[7] = want;
  if (want === 1) { me.look[7] = randomGirl(); if ([0, 2, 3].includes(hair)) me.look[1] = Math.random() < 0.6 ? 1 : 5; } // short, spiky, bald
  if (!want) byName = null;
  me.look = cleanLook(me.look);
  drawPreview();
}
nameInput.addEventListener('input', () => bodyFromName(true));
bodyFromName();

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
  if (!navigator.webdriver) solid?.behind(0); // looking at Prolet
  sound.unlock();
  if (music) radio.play(tuned.s);
  playing = true;
  $('#join').hidden = true;
  $('#hud').hidden = false;
  drawHotbar();
  info(touch ? 'Left thumb walks, right thumb looks around, two fingers zoom. Stop at a table to sit down.' : 'Walk with WASD, drag the mouse to look around, hold Shift to run. Stop at a table to sit down. M: microphone on or off (its button chooses who hears you), Enter: chat, L: laptop, V: map view, scroll: zoom.');
  net.start();
  void defaultMic();
}

// Back after a new version: same place, same chair, no questions
const before = resume();
if (before && me.name) {
  const { map, wantMic: want, ...was } = before;
  const at = map === MAP && (was.table !== null ? !!world.tables[was.table]?.seats[was.seat ?? -1] : !blocked(world, was.x, was.y));
  Object.assign(me, at ? was : SPAWN);
  wantMic = want;
  enter();
  toast('Updated to the new version');
  // The browser may keep the sound off until the first tap or key
  const wake = () => { sound.unlock(); if (music) radio.play(tuned.s); };
  for (const ev of ['pointerdown', 'keydown'] as const) window.addEventListener(ev, wake, { once: true, capture: true });
}

void document.fonts.load('600 20px "Pixelify Sans"', 'AБ').catch(() => {});
requestAnimationFrame(frame);
if (wantSolid) void loadSolid();
if (import.meta.env.DEV) Object.assign(window, { town: { me, world, others, cars, dog, view: () => solid, night: (n: number) => { night = n; } } });
