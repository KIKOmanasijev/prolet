import { dateOf } from './when.js';
import { AccountBox, forget, mySession, tick } from './account.js';
import '@fontsource-variable/rubik';
import './style.css';
import { Atlas, type Pin } from './atlas.js';
import { legs, slope } from '../shared/heights.js';
import { Ambient, around, footOn } from './ambient.js';
import { Pacer } from './pacer.js';
import { Mine, showStats } from './stats.js';
import { Bits } from '../shared/grid.js';
import { atBar, atStation, blocked, buildWorld, compact, COUNTER, fromBar, H, OX, OY, parkBins, SPAWN, stallAt, STATION, TOWN, W, type Dir, type Seat, type Table } from '../shared/world.js';
import { MAPS } from './south2d.js';
import { readSteps, STEPS } from '../shared/wire.js';
import { weather } from '../shared/weather.js';
import { slip, SQUEALS, steerOn, still as rolling } from '../shared/slide.js';
import { assist, crashes, engineOf, inCar, nameOf, outline, PATROL, sizeOf, REACH, roll, STICKERS, TAXI, type Car, type CarStep, SHOWN } from '../shared/cars.js';
import { isTraffic, CHASER, townCars } from '../shared/traffic.js';
import { ASK_REACH, ASKERS, GIFTS, PARKING, type Town } from '../shared/streets.js';
import { Board } from './board.js';
import { Dash } from './dash.js';
import { Health } from './health.js';
import { Body as Asks } from './needs.js';
import { clockOf, MEDALS, medalOf, RACES } from '../shared/race.js';
import { CLASSES } from '../shared/streetrace.js';
import { alive, FISH, FISH_REACH, FISHING } from '../shared/fish.js';
import { ALL, dayOf, todays, type Today } from '../shared/tasks.js';
import { costOf, forSaleAt, tradeIn } from '../shared/garage.js';
import { pace, SITS, TOILETS, toiletAt, WC } from '../shared/needs.js';
import { wheelIcon } from './wheel-icons.js';
import { glide, stuck as jammed } from '../shared/solid.js';
import { AWAY, CHAIR, Chairs, GRAB, SET } from '../shared/chairs.js';
import { Impact } from './three/contact.js';
import { stagger, type CarHit } from './car-hit.js';
import { Fight } from './fight.js';
import { Finder } from './finder.js';
import { develop as graded, inPicture, SHOT } from '../shared/photo.js';
import { isPress, PRESS_WORD } from '../shared/look.js';
import { FIST, STEP_OUT } from '../shared/health.js';
import { BODIES, cleanLook, HAIR_STYLES, isGirl, LOOK_SIZES, randomGirl, randomLook, type Look } from '../shared/look.js';
import { girlName, lookFor } from '../shared/names.js';
import { ID_LEN, MAX_TARGETS, pack, packAll } from '../shared/audio.js';
import { bruise } from './bruise.js';
import { asApp, resume, Updater, VERSION } from './update.js';
import { agree, Safety } from './safety.js';
import { CLAUS_AT } from '../shared/vlahov.js';
import { APP, SITE, SOCKET } from './site.js';
import { guided, homescreen } from './homescreen.js';
import { news as whatsNew, reading } from './news.js';
import { apart, bound, loudness, mates as together, mayLink, RANGE, townwide, WORTH } from '../shared/hearing.js';
import { BANK, inReach, isOwner, OWNER } from '../shared/bank.js';
import { DRINKS, NOTHING, TO_GO } from '../shared/drinks.js';
import { FOOD_PRICES, FOODS, THIRDS } from '../shared/food.js';
import { dish } from './dish.js';
import { broken, fit, fixCosts, fresh, fuelCosts, stationAt, unstep, type Wear } from '../shared/wreck.js';
import { cleanStation, STATIONS, type Tuned } from '../shared/radio.js';
import { YELLS } from '../shared/yell.js';
import { CAMERA, FLIGHT, GIFT, JACKET, GUITAR, SANTA, handsFull, cleanWear, indoors, ITEMS, STALLS, type Item, type ItemId } from '../shared/bag.js';
import { DRIVER_AT, TAXI_AT } from '../shared/busstop.js';
import { inStation, JAIL, shut, spotAt } from '../shared/station.js';
import { DOOR, HALL, inHub } from '../shared/greenhub.js';
import { SHOP } from '../shared/online.js';
import { GREENHUB_SEAT } from '../shared/maalo.js';
import { COFFEE_AT } from '../shared/south.js';
import { FIVE_REACH, FIVE_WAIT, SAY, type Say } from '../shared/greet.js';
import { Ask } from './ask.js';
import { Bag } from './bag.js';
import { Friends } from './friends.js';
import { Council } from './council.js';
import { Nudge } from './nudge.js';
import { Rush } from './rush.js';
import { turning } from './medals.js';
import { Career, payOf } from './career.js';
import { pageXp } from '../shared/legacy.js';
import { Todo, type Row, type Sheet } from './todo.js';
import { Glide, Timing } from './glide.js';
import { titleOf, DRIVER, LAW, OFFICER, PRICES, priceOf, STOPS, TIDY, type Job } from '../shared/jobs.js';
import { LEVELS, toNext } from '../shared/levels.js';
import type { CareerId } from '../shared/careers.js';
import { Online } from './online.js';
import { Shifts } from './shifts.js';
import { Order } from './order.js';
import { CLOTHES } from '../shared/acts.js';
import { Kitchen } from './kitchen.js';
import { Ponikva } from './ponikva.js';
import { AREA, map2d } from './ponikva2d.js';
import { inHut, up } from '../shared/ponikva.js';
import { APRONS, Counter, DOES } from './trade.js';
import { withHair } from '../shared/barber.js';
import { CrewBox } from './crews.js';
import { Evening, type Stage } from './events.js';
import { Shoot } from './shoot.js';
import { DISHES, STOVE } from '../shared/kitchen.js';
import { LawBox } from './law.js';
import { Firms } from './firms.js';
import { GoodsBox } from './goods.js';
import { Ajvar } from './ajvar.js';
import { QuizNight } from './quiz.js';
import { Agenda } from './agenda.js';
import { fanfare } from './beats.js';
import { EVENTS } from '../shared/council.js';
import { inBar } from '../shared/quiz.js';
import { KIT } from '../shared/ajvar.js';
import { priceNow } from '../shared/market.js';
import { StreetBox } from './streetrace.js';
import { Wedding } from './wedding.js';
import { honk } from './wedding-tune.js';
import { wearOf as feastWear } from '../shared/wedding.js';
import { Homes } from './homes.js';
import { doorSpot, homeAt, inHome, ROOM } from '../shared/homes.js';
import { secret, Work } from './work.js';
import { falls, FALL, isMoped, MOPED_LEVEL, MOPED_PRICE, WORK_MOPED } from '../shared/moped.js';
import { beep, hornIcon, Mopeds, type SceneCar } from './moped.js';
import { sirenIcon, WAIL, wail } from './siren.js';
import { LASTS, type Burst } from './bursts.js';
import * as fx from './effects.js';
import { glyph, Phone, type App as PhoneApp } from './phone.js';
import { LINE } from '../shared/calls.js';
import greeting from './voicemail.mp3?url';
import { RISE_TIME } from './fireworks.js';
import { boom, notes, pluck } from './guitar.js';
import { handIcon, itemIcon } from './items.js';
import { packOver, readOver, type Over } from '../shared/tops.js';
import { LEAP, MAP, cleanText, MAX_CHAT, MAX_NAME, type Player, type ServerMsg } from '../shared/protocol.js';
import { sprite, type Canvas, type Ctx } from './canvas.js';
import { dropFlat, gaps, modestArt, nextArt, pic, setArt, want, whenArt } from './art.js';
import { fromWeb } from './art-web.js';
import { Falls, limit, lower } from './fall.js';
import { against, BUMP, hop, HOP, push } from './move.js';
import { beats as beatsOf, HAND_OVER, jumpHeight, lasts, planVault, vaultPoint, type Vault } from './vault.js';
import { blinking, AT_MOUTH, facing, GO, hash, LANDS, Motion, RUN, sipFrame, sipping, Track } from './motion.js';
import type { View3D } from './three/view.js';
import type { Level, Wish } from './three/quality.js';
import { nextSight, type Sight } from './sight.js';
import { nightAt, Renderer, TILE, type Act, type Actor } from './render.js';
import { bankIcon, brakeIcon, cup, jumpIcon, micIcon, person, portrait, sign, tableIcon, thing, yellIcon, type Outfit } from './sprites.js';
import { Net, type Status } from './net.js';
import { READY, Waiter } from './waiter.js';
import { Voice } from './voice.js';
import { Sound } from './audio.js';
import { Radio } from './radio.js';
import { Dog } from './dog.js';
import { Regulars } from './bots.js';

const $ = <E extends HTMLElement>(sel: string) => document.querySelector(sel) as E;
const world = compact(buildWorld());
$<HTMLCanvasElement>('#logo').getContext('2d')!.drawImage(sign(), 0, 0);
// Pictures arrive while you already walk around. When one is gone, a new version is online: get that page, unless somebody is playing
setArt(fromWeb, () => { if (!playing && !typing()) (window as unknown as { again?: () => void }).again?.(); });
want('ui', 'map');
nextArt(() => { try { sessionStorage.removeItem('prolet-again'); } catch { /* storage blocked */ } });
const renderer = new Renderer(world);
const touch = matchMedia('(pointer: coarse)').matches; modestArt(touch);
const sound = new Sound((bytes) => {
  // Through the server only for those who would really hear it, my table first
  if (!me.mic) return;
  const ears = [...others.values()].filter((p) => p.id !== myId && !p.asleep && !safety.has(p.id) && loudness(p, me) >= WORTH), to = ears.filter((p) => voice.state(p.id) !== 'connected');
  if (to.length > MAX_TARGETS) net.sound(packAll(ears.filter((p) => !to.includes(p)).map((p) => p.id), bytes));
  else if (to.length) net.sound(pack(to.map((p) => p.id), bytes));
}, touch);
const canvas = $<HTMLCanvasElement>('#game');
const ctx = canvas.getContext('2d') as Ctx;

/* ---------- the view from behind: loaded while the title screen shows, the map from above is there until then ---------- */
/** How much the 3D view may cost: chosen in the phone, or found out by itself (kept for a week, then it tries again). */
let wish: Wish = 'auto', found: { l: Level; at: number } | null = null;
const lately = () => (found && Date.now() - found.at < 7 * 864e5 ? found.l : undefined);
let solid: View3D | null = null, wantSolid = true, loadingSolid = false, first = false;
const inside3d = (): Sight => (solid?.first ?? first ? 'first' : '3d'), seen = (): Sight => (wantSolid ? inside3d() : 'map');
const deep = () => (wantSolid && !solid?.lost ? solid : null);
/** The map stands in with little until the 3D view is there; when that stands still for so long, with everything. Not merely because it is slow: fetching and unpacking the whole map as well would make a slow device slower still. */
let patience = 6000;
/** Not my choice but this device's: the map shows, and next time 3D is tried again. */
let gaveUp = false, sorry = '';
/** Phones: how often the page fell over lately, and what it may still try. */
const fallen = touch && !navigator.webdriver ? new Falls(VERSION) : null;
function flat(why: string) { wantSolid = false; gaveUp = true; $('#world').hidden = true; ctx.clearRect(0, 0, canvas.width, canvas.height); drawHotbar(); if (playing) toast(why); else sorry = why; }
/** The bar on the screen: the pictures are its first tenth, the town in 3D the rest. */
function building(p: number) {
  const bar = $('#loading'), n = Math.round(10 + p * 90); bar.hidden = false; bar.setAttribute('aria-valuenow', String(n));
  bar.querySelector('p b')!.textContent = `${n}%`; bar.querySelector<HTMLElement>('.track i')!.style.transform = `scaleX(${n / 100})`;
}
async function loadSolid(anyway = false, tries = 0) {
  if (solid || loadingSolid) return;
  loadingSolid = true;
  // The second look is for an answer that came while the page was too busy to hear it
  let slow = 0; const watch = (p: number) => { clearTimeout(slow); if (p < 1) slow = window.setTimeout(() => { slow = window.setTimeout(() => { patience = 0; }, Math.min(500, patience)); }, patience); building(p); };
  watch(0);
  try {
    const { View3D } = await import('./three/view.js');
    const gl = $<HTMLCanvasElement>('#world');
    chairs3 = await import('./three/chairs.js'); (pitch3 = await import('./three/football.js')).stand(chairs3.looseChairs); (koleda3 = await import('./three/koleda.js')).stand(chairs3.looseChairs); (street3 = await import('./three/streetrace.js')).stand(chairs3.looseChairs); (wedding3 = await import('./three/wedding.js')).stand(chairs3.looseChairs); (signs3 = await import('./three/firmsigns.js')).stand(chairs3.looseChairs); signs3.signs(firms.list); (await import('./three/ponikvasign.js')).stand(chairs3.looseChairs); (projects3 = await import('./three/projects.js')).stand(chairs3.looseChairs); projects3.show(council.now); (homes3 = await import('./three/homes.js')).stand(chairs3.looseChairs); homes3.room(homes.room); (await import('./three/salon.js')).stand(chairs3.looseChairs); (field3 = await import('./three/field.js')).stand(chairs3.looseChairs); field3.season(goods.field); (market3 = await import('./three/market.js')).stand(chairs3.looseChairs); market3.stoves([...ajvar.pots.values()]); (stage3 = await import('./three/stage.js')).stand(chairs3.looseChairs); pub.hangs(true);
    const cap = limit(fallen?.n ?? 0), most = cap === 'map' ? 'light' : cap, tame = most !== 'high'; fallen?.start();
    solid = await View3D.create(world, gl, { touch, night, anyway: anyway || navigator.webdriver, wish: tame && wish !== 'auto' ? lower(wish, most) : wish, found: tame ? lower(lately() ?? 'high', most) : lately(), at: { x: me.x, y: me.y } }, watch); solid.onLevel = (l) => { found = { l, at: Date.now() }; save(); };
    solid.see(first, back); if (!navigator.webdriver) solid.onStruggle = () => flat('3D-приказот е претежок за овој уред, затоа еве ја мапата. ' + (touch ? '„Поглед“ во телефонот' : 'V') + ' пробува повторно.');
    gl.hidden = !wantSolid;
    solid.onLost = () => { if (!document.hidden) fallen?.count(); toast('Графичката картичка застана за момент: еве ја мапата додека се врати'); };
    solid.onGone = () => { if (!playing || !updater.go(`card ${Date.now()}`)) location.reload(); };
    if (touch) setTimeout(() => { if (deep()) dropFlat(); }, 3000);
    if (me.seat !== null) faceTable(); else if (playing && !navigator.webdriver) solid.behind([0, -Math.PI / 2, Math.PI / 2, Math.PI][me.dir]);
  } catch (e) {
    console.warn('3D', e);
    const soft = (e as Error).name === 'NoCard' || /WebGL/i.test(String((e as Error).message));
    if (tries < 1 && !soft) { clearTimeout(slow); loadingSolid = false; await new Promise((ok) => setTimeout(ok, 1500)); return loadSolid(anyway, tries + 1); }
    flat('Овој уред не може добро да прикаже 3D, затоа еве ја мапата');
  }
  clearTimeout(slow); loadingSolid = false; $('#loading').hidden = true;
}
const SEEN: Record<Sight, string> = { first: 'Поглед низ твоите очи', '3d': 'Поглед зад рамото', map: 'Поглед одозгора' };
function toggleView() {
  const to = gaveUp ? inside3d() : nextSight(seen()); wantSolid = to !== 'map'; first = to === 'first'; if (wantSolid) solid?.see(first); gaveUp = false; save(); stopWalking(); drawHotbar();
  $('#world').hidden = !wantSolid || !solid;
  toast(SEEN[to]);
  if (wantSolid) void loadSolid(true); else ctx.clearRect(0, 0, canvas.width, canvas.height);
}
/** Sitting down: look over your own shoulder at the table. */
function faceTable() { if (solid && me.table !== null && !navigator.webdriver) solid.behind(facing(seatOf(me))); }
/** Chairs that somebody carried to another table, or carries now. */
const chairs = new Chairs(world); let chairs3: typeof import('./three/chairs.js') | null = null, pitch3: typeof import('./three/football.js') | null = null, koleda3: typeof import('./three/koleda.js') | null = null, street3: typeof import('./three/streetrace.js') | null = null, wedding3: typeof import('./three/wedding.js') | null = null, signs3: typeof import('./three/firmsigns.js') | null = null, homes3: typeof import('./three/homes.js') | null = null, field3: typeof import('./three/field.js') | null = null, market3: typeof import('./three/market.js') | null = null, projects3: typeof import('./three/projects.js') | null = null, stage3: typeof import('./three/stage.js') | null = null;
const seatOf = (p: { x: number; y: number; dir: Dir; table: number | null; seat: number | null }): Seat => (p.table === null ? undefined : chairs.seat(p.table, p.seat ?? 0) ?? world.tables[p.table].seats[p.seat ?? 0]) ?? { x: p.x, y: p.y, dir: p.dir };

/* ---------- state ---------- */

interface Body extends Player { carHit?: CarHit; /** when a fist or a car hit them */ hitAt?: number; track: Track; body: Motion; talking: boolean; bubble?: string; bubbleUntil: number; /** the photographer has the camera at the eye */ aimUntil?: number; /** when the laptop was last opened or closed */ lidAt: number; yellUntil: number; /** when the last jump began, and whether the feet are off the ground */ leapt: number; /** over something this high */ over?: Over; up?: boolean }
const others = new Map<string, Body>(); // everyone, including me once welcomed
let myId = '';
const me = { name: '', look: randomLook() as Look, x: SPAWN.x, y: SPAWN.y, dir: 0 as Dir, moving: false, vx: 0, vy: 0, table: null as number | null, seat: null as number | null, mic: false, near: true, whisper: false, wear: 0, hand: 0, drink: null as number | null, food: null as number | null, laptop: false, bank: false, car: null as number | null, carSeat: null as number | null, call: null as string | null, /** has the microphone in Пролет, or listens to it from elsewhere */ sings: undefined as true | undefined, tunes: undefined as true | undefined };
const waiter = new Waiter(world);
/** What I did here, only for my own start page. */
const tally = new Mine();
const regulars = new Regulars(world);
/** The café a table outside belongs to; nothing inside Prolet. */
const cafeOf = (table: number | null | undefined) => (table == null ? undefined : world.tables[table]?.cafe);
const onBench = () => me.table !== null && !!world.tables[me.table]?.bench;
let again = false; // asked for the menu once more on a terrace
/** Every car in town. Other people's cars play back slightly late, like their walking. */
/** The server's clock, for everything that rolls. */
const timing = new Timing();
type CarView = Car & { glide: Glide };
const cars = new Map<number, CarView>(townCars().map((c) => [c.id, { ...c, glide: new Glide(timing, isTraffic(c.id) ? 125 : 75) }]));
/** The mopeds as they are drawn, and when somebody fell off one. */
const mopeds = new Mopeds(), fell = new Map<string, number>();
/** The car I drive is mine, or the moped. */
const ownRide = (): boolean | 'moped' => me.car !== null && ownedBy.get(me.car) === myId && (isMoped(cars.get(me.car)?.color) ? 'moped' : true);
/** Dents and petrol of the cars that are not as they stood there first, and what plays in them. */
const wear = new Map<number, Wear>(), carTunes = new Map<number, number>(), wearOf = (id: number) => wear.get(id) ?? fresh(id);
const carRadio = new Radio(() => sound.context, () => {}); let quietAt = 0;
const radio = new Radio(() => sound.context, () => { drawHotbar(); drawStations(); });
const ambient = new Ambient(() => sound.context);
let tuned: Tuned = { s: 0, at: 0 }, music = true;
/** -1 far left to 1 far right, the way I look now. */
const sideOf = (x: number, y: number, wide = 9) => { const [rx, ry] = deep()?.steer(1, 0) ?? [1, 0]; return Math.max(-1, Math.min(1, ((x - me.x) * rx + (y - me.y) * ry) / wide)); };
const fromDog = (): [number, number] => [Math.max(0, 1 - Math.hypot(dog.x - me.x, dog.y - me.y) / 11) ** 1.5, sideOf(dog.x, dog.y)];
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
  if (typeof s.people === 'number' && s.people >= 0 && s.people <= 2) sound.people = s.people;
  me.near = s.everyone !== true; // people around me, unless the whole town was chosen
  me.wear = cleanWear(s.wear);
  if (typeof s.around === 'number' && s.around >= 0 && s.around <= 1 && (s.heard || s.around !== 0.6)) ambient.volume = s.around; // 0.6 was the loud start before 1.86.1, when hardly anybody could change it
  if (s.view === 'map') wantSolid = false; first = s.view === 'first';
  if (s.back > 1 && s.back < 10) back = s.back;
  if (['light', 'middle', 'high'].includes(s.wish)) wish = s.wish; if (['light', 'middle'].includes(s.found?.l) && s.found.at > Date.UTC(2026, 11, 31, 22) /* what was found before was too low */) found = { l: s.found.l, at: s.found.at };
  if (Number.isInteger(s.closer) && Math.abs(s.closer) < 10) renderer.zoom = s.closer;
}
function save() {
  try { localStorage.setItem('prolet', JSON.stringify({ everyone: !me.near, hold: holdTalk, bag: bag.keep(), wear: me.wear, name: me.name, look: me.look, picked: bodyPicked, music, volume: radio.volume, people: sound.people, around: ambient.volume, heard: 1, closer: renderer.zoom, view: gaveUp ? inside3d() : seen(), back: solid?.dist ?? back, wish, found })); } catch { /* storage blocked */ }
}
/** One secret per tab: it lets a reconnect continue as the same person. */
const key = (() => {
  let k = '';
  try { k = sessionStorage.getItem('prolet-key') ?? ''; } catch { /* storage blocked */ }
  if (!k) { k = [...crypto.getRandomValues(new Uint8Array(20))].map((b) => b.toString(16).padStart(2, '0')).join(''); try { sessionStorage.setItem('prolet-key', k); } catch { /* fine */ } }
  return k;
})();

/* ---------- network and voice ---------- */

/** This page does not know where I am: with an account the town tells me. */
let lost = true;
/** Everybody who is really here. */
const awake = () => [...others.values()].filter((p) => !p.asleep);

const numbers = new Map<number, string>(); // see wire.ts
const net = new Net(SOCKET,
  () => ({ t: 'hello', ...(APP && { app: true }), map: MAP, v: 8, key, purse: secret, ...(mySession() && { session: mySession()!, wake: lost }), had: bag.coins, bag: bag.keep().items, name: me.name, look: lookFor(me.name, me.look), x: me.x, y: me.y, dir: me.dir, table: me.table, seat: me.seat, mic: me.mic, near: me.near, whisper: me.whisper, again: !!myId || !!before, own: me.car !== null && me.carSeat === 0 && (ownedBy.has(me.car) ? ownRide() : (!myId && before?.own) || false), wear: me.wear, hand: me.hand, drink: me.drink, food: me.food, laptop: me.laptop, bank: me.bank, radio: tuned, car: me.car, carSeat: me.carSeat, carAt: carSpot() ?? undefined }), onMessage, onStatus, undefined, (data) => {
    if (data[0] === STEPS) { const m = readSteps(data); for (const [n, x, y, d, on] of m.people) { const id = numbers.get(n); if (id) stepped(id, x, y, d, on === 1); } carSteps(m.cars); return; }
    const from = new TextDecoder().decode(data.subarray(0, ID_LEN));
    const p = others.get(from);
    if (p && loudness(me, p) >= WORTH / 2 && voice.state(from) !== 'connected') void sound.hear(from, data.subarray(ID_LEN));
  });
const voice = new Voice(() => myId, (to, data) => net.send({ t: 'sig', to, data }), (id, track) => sound.play(id, track), () => drawTable());

/* ---------- new versions ---------- */

/** Where the car I drive stands: a town that just started again has all cars back in their places. */
function carSpot(): [number, number, number] | null { const c = me.car !== null && me.carSeat === 0 ? cars.get(me.car) : undefined; return c ? [c.x, c.y, c.a] : null; }

/** The window over which the notice was put. */
let noticed: Element | null = null;
const updater = new Updater(
  () => {
    if (!playing) return !typing();
    const now = performance.now();
    return !typing() && !busyPanel() && !friends.wheel.open && !mobile.open && !mobile.call && !me.moving && $('#blocker').hidden && ![...others.values()].some((p) => p.mic && (p.id === myId ? sound.talking('me', now) : loudness(me, p) > 0.1 && sound.talking(p.id, now)));
  },
  () => ({ name: me.name, look: me.look, carAt: carSpot(), map: MAP, x: me.x, y: me.y, dir: me.dir, table: me.table, seat: me.seat, drink: me.drink, food: me.food, laptop: me.laptop, bank: me.bank, wear: me.wear, hand: me.hand, whisper: me.whisper, wantMic, car: me.car, carSeat: me.carSeat, own: ownRide() }),
  (left) => {
    if (!playing) return;
    const n = $('#update'), over = [...document.querySelectorAll('dialog[open]')].pop() ?? null; n.hidden = left === null && !!over; if (n.hidden) return; // nothing to see while it only waits for the window to close
    // An open window lies above everything else on the page, so this has to come up after it
    if (n.showPopover && (over !== noticed || !n.matches(':popover-open'))) { noticed = over; if (n.matches(':popover-open')) n.hidePopover(); n.showPopover(); }
    n.querySelector('b')!.textContent = left === null ? 'Има нова верзија' : `Има нова верзија: освежување за ${left}`;
    n.querySelector('span')!.textContent = left === null ? 'Екранот сам ќе се освежи за момент. Остануваш каде што си.' : 'Екранот ќе се затемни за момент, па повторно си на истото место.';
  },
  () => typing() || busyPanel() || friends.wheel.open || mobile.open,
);

if (APP) void asApp(() => playing);
let barredFor = 0;
function onStatus(s: Status) {
  if (s === 'online') { hum(); return block(null); }
  if (s === 'connecting') return;
  if (s === 'offline') return toast('Врската се прекина. Се поврзувам повторно…');
  leaveLocally();
  if (s === 'old') {
    // Once by itself; a page that is still old after that has to be refreshed by hand
    if (APP) { block('Градот е обновен', 'Ја симнуваме новата верзија. Почекај малку…', 'Обиди се повторно'); void updater.hurry().then((ok) => { if (!ok) block('Градот е обновен', updater.store ? 'Обнови ја апликацијата од продавницата за да влезеш.' : 'Новата верзија не се симна. Провери ја врската.', 'Обиди се повторно'); }); return; }
    if (updater.go(`map after ${MAP}`)) return;
    return block('Градот е обновен', 'Освежи ја страницата за да влезеш.', 'Обиди се повторно');
  }
  if (s === 'replaced') block('Веќе си во друг прозорец', 'Градот е отворен на друго место со истиот лик.', 'Продолжи тука');
  if (s === 'barred') { const h = Math.ceil(barredFor / 3_600_000); return block('Не можеш да влезеш', `Поради пријави од други играчи, влезот е затворен уште ${h > 48 ? `${Math.ceil(h / 24)} дена` : h === 1 ? 'еден час' : `${h} часа`}. Ако мислиш дека е грешка, пиши ни: ${SITE}/contact.html`, 'Обиди се повторно'); }
  if (s === 'full') block('Градот е полн', 'Моментално има премногу луѓе. Обиди се повторно за малку.', 'Обиди се повторно');
}

function onMessage(m: ServerMsg) {
  if (m.t === 'barred') { barredFor = m.left; return; }
  if (safety.hear(m) || friends.hear(m) || career.take(m) || online.take(m) || trade.take(m) || kitchen.take(m) || shifts.take(m) || meals.take(m) || mountain.hear(m) || evening.take(m) || crews.take(m) || shoot.take(m) || law.take(m) || firms.take(m) || goods.take(m) || ajvar.take(m) || pub.take(m) || agenda.take(m) || council.take(m) || street.take(m) || homes.take(m) || wedding.take(m)) return;
  switch (m.t) {
    case 'welcome': {
      numbers.clear(); crossing = undefined; wear.clear(); carTunes.clear(); chairs.read(m.chairs ?? []);
      myId = m.id; lost = false;
      if (m.out && mySession()) { forget(); setTimeout(() => toast('Најави се повторно за да го вратиш профилот'), 3000); drawProfile(); }
      if (m.woke) { const p = m.players.find((q) => q.id === myId); if (p) { Object.assign(me, { x: p.x, y: p.y, dir: p.dir, moving: false }); if (p.table === null && jammed(world, p.x, p.y)) Object.assign(me, backTo(p)); others.delete(myId); setTimeout(() => toast('Добро утро! Продолжуваш таму каде што заспа'), 600); } }
      { const mine = m.players.find((q) => q.id === myId)?.name; if (mine && mine !== me.name && me.name) { me.name = mine; save(); } } // somebody else had mine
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
      mobile.settle(m.players.find((p) => p.id === m.id)?.call);
      break;
    }
    case 'radio': {
      const s = cleanStation(m.s);
      if (s === null || m.at <= tuned.at) return;
      tune({ s, at: m.at });
      if (!m.by || APP) return;
      const now = performance.now();
      info(`${m.by} пушти ${STATIONS[s].name}`);
      if (m.mad) waiter.argue(m.mad.who, m.by, m.mad.line, now); else waiter.bartender.approve(now, STATIONS[s].name);
      return;
    }
    case 'player': heard.add(m.p.id); upsert(m.p); break;
    case 'left': removePlayer(m.id); break;
    case 'move': stepped(m.id, m.x, m.y, m.d, m.m); return;
    case 'who': for (const [n, id] of m.n) numbers.set(n, id); return;
    case 'moves': for (const [id, x, y, d, on] of m.m) stepped(id, x, y, d, on === 1); return;
    case 'chairs': { const had = chairs.held(myId); chairs.read(m.c); const has = chairs.held(myId); if (had !== has) { sound.effect('grab', fx.thump, has === undefined ? 0.2 : 0.1, 0); drawHotbar(); if (has !== undefined && !toldChair) { toldChair = true; toast('Однеси го столот до друга маса и стави го таму'); } } return; }
    case 'cars': carSteps(m.c); return;
    case 'wear': for (const w of m.w) wear.set(w[0], unstep(w)); return;
    case 'carRadio': for (const [c, s] of m.c) { if (s === null) carTunes.delete(c); else carTunes.set(c, s); if (c === me.car) toast(s === null ? 'Радиото во колата е исклучено' : `Во колата свири ${STATIONS[s].name}`); } return;
    case 'chat': {
      say(m.scope === 'table' ? `${m.name} (шепоти)` : m.name, m.text);
      const b = others.get(m.id);
      if (b) { b.bubble = m.text; b.bubbleUntil = performance.now() + 4000 + m.text.length * 60; }
      return;
    }
    case 'yell': {
      const b = others.get(m.id), now = performance.now();
      if (!b) return;
      b.bubble = YELLS[m.line] ?? YELLS[0]; b.bubbleUntil = now + 2200; b.yellUntil = now + 900;
      dog.yell(b.body, now);
      info(`${m.id === myId ? 'Ти му викна' : `${b.name} му викна`} на Серџо`);
      return;
    }
    case 'jump': { const b = others.get(m.id); if (b && m.id !== myId) { b.leapt = performance.now() + 150; b.over = readOver(m.over); } return; } // their steps are shown that late, too
    case 'five': return fived(m.from, m.to, m.hit);
    case 'say': return said(m.id, m.what, m.line);
    case 'deed': return did(m);
    case 'sig': void voice.receive(m.from, m.data); return;
    case 'purse': {
      const { t: _, ...p } = m, up = work.pay(p, career.founder); bag.coins = p.coins; save(); bag.draw(); if (!menu.hidden) drawMenu();
      if (up) { sound.unlock(); sound.effect('jingle', fx.jingle, 0.6); } else if (p.got && p.got.den > 0) { sound.unlock(); sound.effect('coins', fx.coins, 0.4); }
      return;
    }
    case 'jail': return locked(m.left, m.x, m.y);
    case 'job': if (m.job?.k === 'police' && work.job?.k !== 'police') toast(touch ? 'Во патрола си. Синото копче е сирената.' : 'Во патрола си. F е сирената.'); work.take(m.job, performance.now()); if (m.job?.k === 'deliver') meals.left(); serving = false; if (m.job?.k !== 'waiter' || m.job.act?.startsWith('Земи:') !== true) waiter.bartender.forget(); return;
    case 'guests': work.come([...m.g, ...ASKERS.map((a) => ({ ...a, table: null, seat: null, drink: null }))]); return;
    case 'town': town = m.town; council.fresh(); return;
    case 'parked': return parked(m.place, m.den);
    case 'thanks': { const g = work.guests.get(ASKERS[m.to]?.id); if (g) { g.say = ASKERS[m.to].thanks[m.line]; setTimeout(() => { g.say = ASKERS[m.to].say; }, 5000); } return; }
    case 'crash': return crashNear(m);
    case 'horn': { const p = others.get(m.id), c = p?.car == null ? undefined : cars.get(p.car); if (c) { const at = carAt(c, performance.now()), [l, s] = from(at.x, at.y, 60), feast = wedding.honks(c.id); sound.effect(feast ? 'honk' : 'beep', feast ? honk : beep, l * 0.4, s); } return; }
    case 'fell': { const t = performance.now(); fell.set(m.id, t); mopeds.fell(m.c, t); if (m.id === myId) { stopWalking(); me.vx = me.vy = 0; } return; }
    case 'carHit': {
      const target = others.get(m.id);
      if (target && !calm.matches && !target.asleep && target.car == null && target.table === null) {
        target.carHit = { at: performance.now(), vx: m.vx, vy: m.vy }; target.hitAt = performance.now();
      }
      return;
    }
    case 'fish': fished(m); return;
    case 'tasks': today = { d: m.d, n: m.n }; return;
    case 'paint': for (const [id, color, who] of m.c) { const c = cars.get(id); if (c) c.color = color; if (who) ownedBy.set(id, who); else ownedBy.delete(id); } return;
    case 'needs': { fullCup = !!m.sip; const tip = asks_of.set(m.n); if (tip) toast(tip); return; }
    case 'health': { const less = health.set(m.hp, m.full); if (m.why && less > 0) { toast(m.why); if (me.car === null) jolt(Math.min(12, less * 0.4)); } return; }
    case 'bump': return bumped(m);
    case 'faint': return fainted(m.x, m.y);
    case 'heat': dash.heat = m.n; return;
    case 'punch': return struck(m);
    case 'phone': mobile.hear(m); return;
    case 'note': toast(m.text); info(m.text); return;
    case 'round': for (const id of m.ids) { const p = others.get(id); if (p && p.drink !== null) waiter.served.set(id, p.drink); } return;
    case 'bag': return bag.sync(m.items);
    case 'bought': return bought(m.id);
    case 'full':
      if (m.what === 'car') return toast('Оваа кола е полна');
      toast('Сите столчиња на оваа маса се зафатени. Донеси стол од друга маса.'); if (me.table === null && !me.mic) sound.closeMic();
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
  const now = performance.now(); if (!jump && list.length) timing.hear(Math.max(...list.map((c) => c[5])), now);
  for (const [id, x, y, a, v, at] of list) {
    const c = cars.get(id);
    if (!c) continue; if (me.car === id && me.carSeat === 0 && !jump) { c.glide.clear(); continue; } // my own car goes where I drive it
    if (isTraffic(id) && !c.glide.empty && !jump) Object.assign(c, { v, at }); else Object.assign(c, { x, y, a, v, at });
    if (jump) c.glide.clear(); c.glide.push(at, x, y, a, v);
  }
}
/** Where a car is drawn right now. */
function carAt(c: CarView, now: number) { return (me.car === c.id && me.carSeat === 0) ? c : c.glide.at(now) ?? c; }
const riders = (car: number) => [...others.values()].filter((p) => (p.id === myId ? me.car : p.car) === car).sort((a, b) => (a.carSeat ?? 0) - (b.carSeat ?? 0));

function upsert(p: Player, quiet = false) {
  const old = others.get(p.id);
  if (p.id === myId) {
    me.drink = p.drink ?? null; me.food = p.food ?? null;
    me.laptop = !!p.laptop;
    me.bank = !!p.bank; if (me.sings !== p.sings || me.tunes !== p.tunes) { me.sings = p.sings; me.tunes = p.tunes; refreshSoon(); }
    if (me.whisper !== !!p.whisper) { me.whisper = !!p.whisper; if (!me.whisper && p.table === null && p.car == null) info('Веќе не шепотиш'); }
    if (me.wear !== (p.wear ?? 0)) { me.wear = p.wear ?? 0; save(); }
    me.hand = p.hand ?? 0;
    bag.draw();
    if ((p.car ?? null) !== me.car || (p.carSeat ?? null) !== me.carSeat) {
      const got = me.car === null;
      me.car = p.car ?? null; me.carSeat = p.carSeat ?? null;
      stopWalking();
      if (me.car === null) { Object.assign(me, { x: p.x, y: p.y, moving: false }); others.get(myId)?.body.place(p.x, p.y); }
      else if (got && onMoped()) toast(me.carSeat !== 0 ? `Седиш одзади. Држи се!${touch ? '' : ' Со E слегуваш.'}` : touch ? 'На мопед си: левиот палец нагоре е гас, надолу е кочница, а лево-десно вртиш. Синото копче е свирката.' : 'На мопед си: W е гас, S е кочница, A и D вртат, F е свирката, а со E слегуваш.');
      else if (got) toast(me.carSeat !== 0 ? `Патник си${touch ? '' : '. Со E излегуваш.'}` : touch ? 'Возиш со левиот палец: нагоре е гас, најгоре е побрзо од ограничувањето, надолу е кочница и назад, а лево-десно вртиш.' : 'Возиш: W е гас, држи Shift за побрзо од ограничувањето, S е кочница и назад, A и D вртат, Space е рачна, а со E излегуваш.');
    }
    if (p.table !== me.table || p.seat !== me.seat) {
      const sat = p.table !== null && me.table === null;
      Object.assign(me, { x: p.x, y: p.y, dir: p.dir, table: p.table, seat: p.seat, moving: false });
      faceTable();
      if (p.table === null) { me.mic &&= p.mic; if (!me.mic) dropMic(); }
      else if (sat) { me.mic = p.mic; applyMic(); }
    }
  } else if (!quiet && !!old?.asleep !== !!p.asleep && old) { if (p.asleep) { gossip('заспа', p.name); sound.drop(p.id); } else if (Date.now() - old.asleep! > 60_000) gossip('се разбуди', p.name); }
  else if (!quiet && !old) { if (!p.asleep) gossip('дојде во градот', p.name); }
  else if (!quiet && old && p.table !== null && p.table === me.table && old.table !== p.table) info(`${p.name} седна на масата`);
  if (!quiet && old && !!old.bank !== !!p.bank) bankNews(p);
  if (!quiet && old && !!old.leash !== !!p.leash) info(p.leash ? `${p.id === myId ? 'Го водиш' : `${p.name} го води`} Серџо на прошетка` : `${p.id === myId ? 'Го пушти' : `${p.name} го пушти`} Серџо`);
  const now = performance.now(), track = old?.track ?? new Track(), body = old?.body ?? new Motion(world, p.x, p.y, p.dir);
  if (!old || old.table !== p.table || old.seat !== p.seat || (old.car ?? null) !== (p.car ?? null) || Math.hypot(old.x - p.x, old.y - p.y) > 6) {
    track.reset(p.x, p.y, now);
    // Walk to the chair, unless they already sat there when we came
    if (p.table !== null) body.sit(seatOf(p), !old || quiet);
    else if (old && old.table !== null) body.stand();
    else body.place(p.x, p.y);
  }
  others.set(p.id, { ...p, carHit: quiet || p.car != null || p.table !== null || p.asleep ? undefined : old?.carHit, track, body, talking: false, bubble: old?.bubble, bubbleUntil: old?.bubbleUntil ?? 0, aimUntil: old?.aimUntil, lidAt: old && !quiet && !!old.laptop !== !!p.laptop ? now : old?.lidAt ?? -1e9, yellUntil: old?.yellUntil ?? 0, leapt: old?.leapt ?? -1e9, over: old?.over });
}

function removePlayer(id: string) {
  const p = others.get(id);
  if (!p || id === myId) return;
  others.delete(id);
  sound.drop(id);
  if (!p.asleep) gossip('си отиде дома', p.name);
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
    if (all.length > 1) what = what.replace('дојде', 'дојдоа').replace('отиде', 'отидоа').replace('заспа', 'заспаа').replace('се разбуди', 'се разбудија');
    info(all.length > 3 ? `${all[0]}, ${all[1]} и уште ${all.length - 2} ${what}` : `${all.join(' и ')} ${what}`);
  }, 700);
}

/** Everybody at my table, or in my car. */
const mates = () => awake().filter((p) => p.id !== myId && together(me, p));

/** Direct voice connections: my table always, and the nearest people I can hear as long as one of us has a microphone on. */
const MAX_NEAR = 16, LINGER = 20_000;
const linger = new Map<string, number>();
/** Nothing goes to or comes from somebody I blocked, and nobody links with who has no voice. */
const linked = (p: Body) => !safety.has(p.id) && !p.gag && !others.get(myId)?.gag;
function syncVoice() {
  const now = performance.now(), table = awake().filter((p) => p.id !== myId && bound(me, p) && linked(p)).map((p) => p.id), near: Body[] = [], heard = [...table];
  for (const p of others.values()) {
    if (p.id === myId || p.asleep || bound(me, p) || !linked(p)) continue;
    // Nothing of a whisper leaves the table, not even over an open line; the others still reach whoever whispers through the server
    if (p.whisper || !mayLink(me, p)) { linger.delete(p.id); if (!p.whisper && loudness(me, p) > 0) heard.push(p.id); continue; }
    const d = apart(me, p), had = (linger.get(p.id) ?? 0) > now;
    if (!townwide(me, p) && !p.sings && !me.sings && d > RANGE + (had ? 3 : 0)) { linger.delete(p.id); continue; }
    heard.push(p.id);
    if (me.mic || p.mic) linger.set(p.id, now + LINGER); // push to talk should not start over every time
    else if (!had) continue;
    near.push(p);
  }
  near.sort((a, b) => Number(!!b.sings) - Number(!!a.sings) || apart(me, a) - apart(me, b)); // whoever has the microphone in Пролет first
  const ids = [...table, ...near.slice(0, MAX_NEAR).map((p) => p.id)];
  voice.sync(ids);
  sound.keep(heard); // the rest of them reach me through the server
  setLevels(heard);
}
function setLevels(ids: Iterable<string>) {
  for (const id of ids) { const p = others.get(id); if (p && id !== myId) sound.level(id, loudness(me, p) * pub.hush_(id)); }
}
let refreshing = 0;
function refreshSoon() { refreshing ||= window.setTimeout(refresh, 120); }

function refresh() {
  clearTimeout(refreshing);
  refreshing = 0;
  syncVoice();
  drawTable();
  drawHotbar();
  drawVoice(); drawTalkNotes(); board.draw();
  const rest = awake().filter((p) => p.id !== myId);
  const box = $('#online');
  box.textContent = '';
  const total = document.createElement('em');
  total.textContent = `Во градот: ${rest.length + 1}`; total.title = 'Сите во градот (Tab)'; total.addEventListener('click', () => board.show());
  box.append(total);
  // Whoever I can hear comes first
  const rank = (p: Body) => (muted.has(p.id) ? 0 : p.mic ? 0 : 100) + Math.min(99, apart(me, p));
  for (const p of rest.sort((a, b) => rank(a) - rank(b)).slice(0, 8)) {
    const d = document.createElement('button');
    d.type = 'button';
    d.className = `who${p.mic ? ' live' : ''}${muted.has(p.id) ? ' muted' : ''}`;
    d.title = muted.has(p.id) ? `Врати звук: ${p.name}` : `Исклучи звук: ${p.name}`;
    d.setAttribute('aria-pressed', String(muted.has(p.id)));
    d.addEventListener('click', () => { d.blur(); toggleMute(p.id); refresh(); });
    d.textContent = p.table === null ? `${p.name}${(p.level ?? 1) > 1 ? ` · ниво ${p.level}` : ''}` : `${p.name} · ${world.tables[p.table]?.name ?? 'table'}`;
    if (p.verified) d.append(tick());
    if (p.level) d.title += `, ниво ${p.level}`;
    box.append(d);
  }
}

/* ---------- tables and microphone ---------- */

const sitButton = $('#sit');
sitButton.addEventListener('click', () => { sitButton.blur(); tableAction(); });
/** Sitting down takes the microphone along as it is. */
function sit(table: number) {
  if (!playing || me.table !== null) return;
  stopWalking();
  sound.unlock();
  net.send({ t: 'sit', table, mic: me.mic });
}

async function getMic() {
  try { await sound.openMic(); return true; } catch (e) {
    const name = (e as DOMException).name;
    toast(name === 'NotAllowedError' ? 'Микрофонот е блокиран. Дозволи го во поставките на прелистувачот.' : name === 'NotFoundError' ? 'Не е пронајден микрофон' : 'Микрофонот не може да се вклучи');
    return false;
  }
}

function stand() { if (me.table !== null) net.send({ t: 'stand' }); }
/** People I do not want to hear, remembered for this tab. */
const muted = new Set<string>((() => { try { const v = JSON.parse(sessionStorage.getItem('prolet-muted') ?? '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []; } catch { return []; } })());
for (const id of muted) sound.mute(id, true);
function toggleMute(id: string) {
  const on = !muted.has(id);
  if (on) muted.add(id); else muted.delete(id);
  sound.mute(id, on);
  try { sessionStorage.setItem('prolet-muted', JSON.stringify([...muted])); } catch { /* storage blocked */ }
  const name = others.get(id)?.name ?? 'them';
  toast(on ? `${name} веќе не се слуша. Ова важи само за тебе.` : `${name} повторно се слуша`);
  drawTable();
}
function applyMic() { if (sound.track) sound.track.enabled = me.mic; voice.setMic(sound.track); }
function dropMic() { voice.setMic(null); sound.closeMic(); }

const audience = () => (me.sings ? 'сите во Пролет' : me.call ? `${others.get(me.call)?.name ?? 'Соговорникот'} и луѓето до тебе` : me.whisper ? (me.table !== null ? 'само твојата маса' : 'само во колата') : me.near ? 'луѓето околу тебе' : 'сите во градот');
/** Blocking and reporting. */
const safety: Safety = new Safety({ send: (m) => net.send(m), name: (id) => others.get(id)?.name ?? 'Играч', toast: (t) => toast(t), before: () => { stopWalking(); held.clear(); closePanels(); }, changed: () => refresh() });
/** The microphone button: who I talk with, and the microphone itself. */
const voiceMenu = $('#voice');
const VOICE: [string, () => string, () => string, () => boolean, () => void][] = [
  ['#v-mic', () => (me.mic ? 'Исклучи го микрофонот' : 'Вклучи го микрофонот'), () => (me.mic ? 'И понатаму ги слушаш другите' : 'Сега никој не те слуша'), () => false, () => void toggleMic()],
  ['#v-near', () => 'Луѓето околу мене', () => 'Погласно одблизу, тивко оддалеку', () => me.near, () => setNear(true)],
  ['#v-all', () => 'Сите во градот', () => 'Се слушате со сите што го избрале истото', () => !me.near, () => setNear(false)],
  ['#v-open', () => 'Постојано вклучен', () => (touch ? 'Допри за да вклучиш, допри за да исклучиш' : 'K го вклучува, K го исклучува'), () => !holdTalk, () => setHold(false)],
  ['#v-hold', () => (touch ? 'Држи за да зборуваш' : 'Држи K за да зборуваш'), () => 'Те слушаат само додека држиш', () => holdTalk, () => setHold(true)],
  ['#v-whisper', () => (me.whisper ? 'Престани да шепотиш' : 'Шепоти'), () => (me.table !== null ? 'Те слуша само твојата маса' : 'Те слушаат само во колата'), () => me.whisper, () => setWhisper(!me.whisper)],
];
function drawVoice() {
  $('#voice-now').textContent = me.mic ? `Микрофонот е вклучен. Те слушаат: ${audience()}.` : 'Микрофонот е исклучен. Никој не те слуша.';
  $('#v-whisper').hidden = me.table === null && me.car === null;
  for (const [sel, name, more, on] of VOICE) { const b = $(sel); b.querySelector('b')!.textContent = name(); b.querySelector('small')!.textContent = more(); if (sel !== '#v-mic') b.setAttribute('aria-pressed', String(on())); }
}
/** Whispering: only the people at my table or in my car hear me; I still hear everyone. It ends when I get up. */
function setWhisper(on: boolean) {
  if (on && me.table === null && me.car === null) return toast('Прво седни на маса, па можеш да шепотиш');
  if (on === me.whisper) return;
  me.whisper = on; // before the server says so: the direct lines to everybody else close right now
  net.send({ t: 'whisper', on });
  toast(on ? `Шепотиш: те слушаат и читаат само ${me.table !== null ? 'на твојата маса' : 'во колата'}` : `Повторно те слушаат: ${audience()}`);
  refresh();
}
$('#t-whisper').addEventListener('click', () => { $('#t-whisper').blur(); setWhisper(!me.whisper); });
function toggleVoice() { if (voiceMenu.hidden) { stopWalking(); if (sheet) showSheet(false); closePanels(); drawVoice(); } voiceMenu.hidden = !voiceMenu.hidden; }
function pickVoice(i: number) { if ($(VOICE[i][0]).hidden) return; voiceMenu.hidden = true; VOICE[i][4](); }
function setNear(near: boolean) {
  if (near === me.near) return;
  me.near = near; save();
  net.send({ t: 'reach', near });
  toast(near ? 'Зборуваш со луѓето околу тебе' : 'Зборуваш со сите во градот');
  refresh();
}
VOICE.forEach(([sel], i) => $(sel).addEventListener('click', () => { $(sel).blur(); pickVoice(i); }));
sound.town = () => ambient.volume;
const aroundRow = $<HTMLInputElement>('#around');
function drawAround() { aroundRow.value = String(Math.round(ambient.volume * 100)); $('#around-val').textContent = `${aroundRow.value}%`; }
const peopleRow = $<HTMLInputElement>('#people'), radioRow = $<HTMLInputElement>('#radio-too');
function drawPeople() { peopleRow.value = String(Math.round(sound.people * 50)); $('#people-val').textContent = `${peopleRow.value}%`; }
peopleRow.addEventListener('input', () => { sound.people = Number(peopleRow.value) / 50; drawPeople(); });
radioRow.addEventListener('input', () => { radio.volume = Number(radioRow.value) / 100; drawVolume(); });
aroundRow.addEventListener('input', () => { ambient.volume = Number(aroundRow.value) / 100; drawAround(); });
for (const r of [aroundRow, peopleRow, radioRow]) r.addEventListener('change', save);
if (APP) radioRow.closest('label')!.hidden = true; // no radio in the app
aroundRow.addEventListener('pointerup', () => aroundRow.blur());
drawAround(); drawPeople();
$('#voice-close').addEventListener('click', () => { voiceMenu.hidden = true; });
function drawTalkNotes() {
   $('#mic-note').textContent = `Влегуваш со исклучен микрофон. ${touch ? 'Копчето со микрофон' : 'Копчето K'} го вклучува, па те слушаат ${me.near ? 'луѓето околу тебе' : 'сите во градот'}.`;
}

/** Talking only while K, or the button on a phone, is held. On the phone line the microphone stays open. */
let holdTalk = saved().hold === true, pressing = false;
function setHold(on: boolean) {
  if (on === holdTalk) return; holdTalk = on; save(); if (on && me.mic && !me.call) { setMic(false); wantMic = false; }
  toast(on ? `Држи ${touch ? 'го копчето' : 'K'} додека зборуваш` : touch ? 'Копчето го вклучува и исклучува микрофонот' : 'K го вклучува и исклучува микрофонот'); refresh();
}
async function talkDown() {
  if (!holdTalk || me.call) return toggleMic();
  pressing = true; if (micBusy || me.mic) return;
  micBusy = true; sound.unlock(); const ok = await getMic(); micBusy = false;
  if (ok && pressing) setMic(true); else if (!me.mic) dropMic();
}
function talkUp() { pressing = false; if (holdTalk && !me.call && me.mic) setMic(false); }
/** Always in sight: does anybody hear me, and how do I change that. */
function drawMicState() {
  const b = $('#mic-state'); b.classList.toggle('live', me.mic);
  b.querySelector('b')!.textContent = me.mic ? 'Микрофонот е вклучен' : 'Микрофонот е исклучен';
  b.querySelector('span')!.textContent = me.mic ? `Те слушаат: ${audience()}` : holdTalk ? 'Држи K за да зборуваш' : 'Притисни K за да зборуваш';
  $('#talk small').textContent = me.mic ? 'Те слушаат' : holdTalk ? 'Држи' : 'Исклучен';
  for (const s of ['#talk', '#s-mic']) $(s).classList.toggle('mute', !me.mic);
}
$('#mic-state').addEventListener('click', () => { $('#mic-state').blur(); toggleVoice(); });

let toldNear = false;
function setMic(on: boolean) {
  me.mic = on; if (on) nudge.hide();
  if (on || !touch) applyMic(); else dropMic(); // a phone plays everything quietly as long as a microphone is open
  net.send({ t: 'mic', on });
  if (on && !holdTalk && me.table === null && !toldNear) { toldNear = true; toast(`Микрофонот е вклучен. Те слушаат: ${audience()}.${touch ? '' : ' Со K го исклучуваш.'}`); }
  refresh();
}

let micBusy = false;
/** In the app whoever talks or writes has an account, so that a report is about somebody. Shows the way there. */
function voiceless() { if (!APP || mySession()) return false; toast('За глас и пораки ти треба профил'); account.show(); return true; }
/** The microphone is off until somebody turns theirs on; after a new version it is as it was. */
let wantMic = false;
const nudge = new Nudge($('#hud'), ['#s-mic', '#talk'], touch ? '' : 'K', () => void toggleMic());
async function defaultMic() {
  if (!wantMic || me.mic || micBusy || (APP && !mySession())) return;
  micBusy = true;
  const ok = await getMic();
  micBusy = false;
  if (!ok || me.mic) return;
  if (playing && wantMic) setMic(true); else dropMic();
}
async function toggleMic() {
  if (micBusy || (!me.mic && voiceless())) return;
  micBusy = true;
  sound.unlock();
  const on = !me.mic && (await getMic());
  micBusy = false;
  wantMic = on;
  setMic(on);
}

/* ---------- ordering from the waiter ---------- */

const menu = $('#menu');
[...DRINKS, 'Засега ништо'].forEach((name, i) => {
  const b = document.createElement('button'), k = document.createElement('kbd');
  b.className = 'btn';
  k.textContent = `${i + 1}`;
  b.append(k);
  if (i < DRINKS.length) {
    const cv = Object.assign(document.createElement('canvas'), { width: 32, height: 32 }), c = cv.getContext('2d')!;
    whenArt(() => { const im = thing(`menu${i}`); c.drawImage(im, (32 - im.width) >> 1, (32 - im.height) >> 1); });
    b.append(cv);
  } else b.classList.add('none');
  b.append(name); if (i < DRINKS.length) b.append(Object.assign(document.createElement('small'), { className: 'price' }));
  b.addEventListener('click', () => { b.blur(); order(i); });
  $('#menu-list').append(b);
});
/** What the kitchen makes, after the drinks; the numbers are taken, so letters. */
const FOOD_KEYS = ['KeyX', 'KeyC', 'KeyV'];
FOODS.forEach((name, i) => {
  const b = document.createElement('button'), cv = Object.assign(document.createElement('canvas'), { width: 32, height: 32 }), small = Object.assign(document.createElement('small'), { className: 'price', textContent: `${FOOD_PRICES[i]} ден` });
  b.className = 'btn food'; dish(cv.getContext('2d')!, i, 3, 16, 16, 1.7); b.append(Object.assign(document.createElement('kbd'), { textContent: FOOD_KEYS[i][3] }), cv, name, small);
  b.addEventListener('click', () => { b.blur(); eat(i); }); $('#menu-list .none').before(b);
});
function eat(i: number) {
  if (menu.hidden || kiosk || cafeOf(me.table)) return;
  if (me.food !== null) return toast('Прво изеди го тоа што е во чинијата');
  if (work.purse && work.purse.coins < FOOD_PRICES[i]) return toast(`${FOODS[i]} чини ${FOOD_PRICES[i]} ден. Немаш толку.`);
  const mine = others.get(myId); me.food = i; if (mine) mine.food = i;
  if (me.drink === null) { me.drink = NOTHING; if (mine) mine.drink = NOTHING; net.send({ t: 'order', drink: NOTHING }); }
  net.send({ t: 'meal', food: i }); waiter.answer(); menu.hidden = true;
}
/** The coffee kiosk in the park uses the same menu, without the cold drinks. */
let kiosk = false;
function openKiosk() { stopWalking(); kiosk = true; }
function drawMenu() {
  $('#menu-title').textContent = kiosk ? 'Ривер' : cafeOf(me.table) ?? waiter.name;
  menu.querySelector('p')!.textContent = kiosk ? `Здраво, ${me.name}! Нешто топло за носење?` : `Здраво, ${me.name}! Што ќе ${cafeOf(me.table) ? 'пиеш' : 'земеш'}?`;
  $('#menu-face').replaceChildren(face(kiosk || cafeOf(me.table) ? STATION_MAN : WAITER));
  for (const b of menu.querySelectorAll<HTMLElement>('.food')) b.hidden = kiosk || !!cafeOf(me.table);
  menu.querySelectorAll<HTMLElement>('#menu-list .btn:not(.food)').forEach((b, i) => { b.hidden = kiosk && i >= TO_GO && i < DRINKS.length; const s = b.querySelector('.price'); if (s && work.purse) s.textContent = `${priceOf(i, work.purse.xp, work.purse.usual)} ден`; });
}
function order(i: number) {
  if (menu.hidden) return;
  if (kiosk) {
    kiosk = false; menu.hidden = true;
    if (i >= TO_GO) return;
    net.send({ t: 'takeaway', drink: i }); tally.add('drinks', 1);
    return info(`Ривер: ${DRINKS[i].toLowerCase()} за носење`);
  }
  again = false;
  // Ordering the same again still sends him to the bar
  waiter.served.delete(myId); waiter.answer();
  me.drink = i < DRINKS.length ? i : NOTHING; if (i < DRINKS.length) tally.add('drinks', 1);
  const mine = others.get(myId);
  if (mine) mine.drink = me.drink;
  net.send({ t: 'order', drink: me.drink });
  menu.hidden = true;
}
$('#t-order').addEventListener('click', () => { $('#t-order').blur(); if (cafeOf(me.table)) { again = true; return; } waiter.call(); toast(`${waiter.name} доаѓа`); });

/* ---------- laptop ---------- */

function toggleLaptop() {
  if (me.table === null || onBench()) return toast('Прво седни на маса, па извади го лаптопот');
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
  const rest = awake().filter((p) => p.id !== myId);
  if (!rest.some((p) => isOwner(p) && inReach(me, p))) return null;
  return rest.some((p) => p.bank) ? 'busy' : 'take';
}
function toggleBank() {
  if (bankUse === 'busy') { const p = [...others.values()].find((q) => q.bank); return toast(p && isOwner(p) ? `${OWNER} полни лаптоп со него` : `Пауербанкот сега е кај ${p?.name ?? 'некого'}`); }
  if (bankUse) return net.send({ t: 'bank', on: bankUse === 'take' });
  toast(isOwner(me) ? 'Прво отвори го лаптопот, па приклучи го пауербанкот' : `Најди го ${OWNER} за да го позајмиш пауербанкот`);
}
function bankLabel() {
  if (isOwner(me)) return me.bank ? 'Исклучи го пауербанкот' : 'Наполни го лаптопот';
  return me.bank ? 'Врати го пауербанкот' : bankUse === 'busy' ? 'Пауербанкот е зафатен' : `Позајми ${BANK} од ${OWNER}`;
}
function bankNews(p: Player) {
  const mine = p.id === myId, who = mine ? 'Ти' : p.name;
  if (isOwner(p)) info(p.bank ? `${who} приклучи ${BANK} на ${mine ? 'твојот ' : ''}лаптоп` : `${who} го исклучи пауербанкот`);
  else info(p.bank ? `${who} позајми ${BANK} од ${OWNER}` : `${mine ? 'Ти му го врати' : `${p.name} му го врати`} пауербанкот на ${OWNER}`);
}

/* ---------- the bag ---------- */

const ask = new Ask();
const isOn = (id: ItemId) => { const i = ITEMS[id] as Item; return id === 'laptop' ? me.laptop : id === 'bank' ? me.bank : i.wear ? !!(me.wear & i.wear) : !!i.hand && me.hand === i.hand; };
const bag = new Bag(saved().bag, () => save(), useItem, isOn, () => { const before = gaps(), im = person({ look: lookFor(me.name, me.look), wear: me.wear }, 'idle', 0, 0); if (gaps() !== before) nextArt(() => bag.draw()); return im; });
const busyPanel = () => (touch && mobile.open) || homes.busy || !stations.hidden || !voiceMenu.hidden || ask.open || bag.open || reading();
function closePanels() { mobile.aside(); stations.hidden = voiceMenu.hidden = true; ask.close(); if (bag.open) { bag.show(false); drawHotbar(); } }
function toggleBag() {
  const on = !bag.open;
  closePanels();
  if (on) { stopWalking(); if (sheet) showSheet(false); bag.show(true); }
  drawHotbar();
}
$('#bag-close').addEventListener('click', () => drawHotbar());
/** What was used up, taken out of the bag once the server says it happened. */
const spending = new Map<string, ItemId>();
function useItem(id: ItemId) {
  const it = ITEMS[id] as Item;
  sound.unlock();
  if (id === 'laptop') return toggleLaptop();
  if (id === 'bank') return toggleBank();
  if (me.car !== null) return toast('Прво излези од колата');
  if (it.wear === JACKET && press()) return toast('Твојата маица останува на тебе');
  if (it.wear) return net.send({ t: 'wear', wear: me.wear ^ it.wear });
  if (it.hand) {
    if (me.hand === it.hand) {
      if (!it.n || id === 'flowers') return net.send({ t: 'hand', hand: 0 });
      const what = it.hand === GIFT ? 'gift' : 'eat'; spending.set(what, id);
      return net.send({ t: 'deed', what });
    }
    const why = handsFull({ table: me.table, car: me.car, leash: !!others.get(myId)?.leash, laptop: me.laptop }, it.hand);
    if (why) return toast(why);
    if (it.n && id !== 'flowers') toast(it.hand === GIFT ? 'Употреби го уште еднаш за да го отвориш' : 'Употреби го уште еднаш за да го земеш');
    return net.send({ t: 'hand', hand: it.hand });
  }
  if (KIT.some((k) => k === id)) { closePanels(); return ajvar.starts(); }
  if (it.deed === 'treat') { if (Math.hypot(dog.x - me.x, dog.y - me.y) > 4) return toast('Серџо е предалеку за да го намириса'); spending.set('treat', id); return net.send({ t: 'deed', what: 'treat' }); }
  if (it.deed === 'photo' && (press() || shoot.lens)) { closePanels(); return finder.toggle(); }
  if (it.deed === 'photo') { closePanels(); return net.send({ t: 'deed', what: 'photo' }); }
  if (it.deed === 'firework') {
    if (me.table !== null) return toast('Прво стани');
    if (inStation(me.x, me.y)) return toast('Не во полициска станица! Излези надвор.');
    if (indoors(me.x, me.y)) return toast('Не тука внатре! Шанкерот ќе се налути. Излези надвор.');
    const a = others.get(myId)?.body.angle ?? 0, far = FLIGHT * 0.78;
    closePanels(); spending.set('firework', id);
    return net.send({ t: 'deed', what: 'firework', dx: Math.sin(a) * far, dy: Math.cos(a) * far });
  }
}
const rush = new Rush();
let bursts: Burst[] = [];
/** How loud something at this spot is for me, and from which side. */
const from = (x: number, y: number, reach: number): [number, number] => [Math.max(0, 1 - Math.hypot(x - me.x, y - me.y) / reach) ** 1.5, sideOf(x, y)];
function did(m: Extract<ServerMsg, { t: 'deed' }>) {
  const p = others.get(m.id), mine = m.id === myId, now = performance.now(), x = p?.body.x ?? m.x, y = p?.body.y ?? m.y, [loud, side] = from(x, y, 16);
  const say = (text: string, ms = 1600) => { if (p) { p.bubble = text; p.bubbleUntil = now + ms; } };
  const item = mine ? spending.get(m.what) : undefined;
  if (item) { spending.delete(m.what); bag.take(item); }
  if (m.what === 'firework') {
    bursts.push({ kind: 'rocket', x: m.x, y: m.y, tx: m.tx, ty: m.ty, at: now, seed: Math.floor(m.x * 71 + m.y * 13 + m.tx * 7) % 9973 });
    const [l, s] = from(m.tx, m.ty, 120); sound.effect('whoosh', fx.whoosh, l * 0.25, s); sound.effect('boom', boom, l * 0.5, s, RISE_TIME);
    sound.bark(...fromDog());
  } else if (m.what === 'photo') { bursts.push({ kind: 'flash', x, y, h: 1.5, at: now }); sound.effect('shutter', fx.shutter, loud * 0.4, side); if (mine) setTimeout(() => { snapping = true; }, LASTS.flash + 60); if (p) p.aimUntil = now + 1100; if (m.who?.includes(myId)) { finder.dazzle(); toast(`${p?.name ?? 'Некој'} те фотографира`); } }
  else if (m.what === 'timer') { say('3', 1000); for (const k of [2, 1]) setTimeout(() => { if (p) { p.bubble = String(k); p.bubbleUntil = performance.now() + 1000; } }, (3 - k) * 1000); if (p) p.aimUntil = now + SHOT.timer + 900; setTimeout(() => { for (const id of m.who ?? []) { const o = others.get(id); if (o) { o.bubble = 'Сирење!'; o.bubbleUntil = performance.now() + 1500; } } }, SHOT.timer - 700); sound.effect('shutter', fx.shutter, loud * 0.1, side); if (m.who?.includes(myId)) toast(`Насмевни се! ${p?.name ?? 'Некој'} те фотографира`); }
  else if (m.what === 'eat') { sound.effect('bite', fx.bite, loud * 0.35, side); say(['Њам!', 'Мммм…', 'Вкусно!'][Math.floor(m.x * 10) % 3]); const fast = mine ? rush.eat(item, now) : null; if (fast) toast(fast); }
  else if (m.what === 'treat') { dog.treat(now); if (mine) toast('Серџо сега те обожава'); }
  else if (m.what === 'gift') {
    bursts.push({ kind: 'paper', x, y, h: 1.3, at: now }); sound.effect('jingle', fx.jingle, loud * 0.5, side); say('Подарок!');
    if (mine && !bag.counted) {
      const wish = (['santa', 'shades'] as ItemId[]).filter((id) => !bag.has.has(id)), all: [ItemId, number][] = [['rocket', 3], ['treat', 4], ['ginger', 2], ...wish.map((id) => [id, 1] as [ItemId, number])], [id, n] = all[Math.floor(Math.random() * all.length)];
      bag.add(id, n); toast(`Внатре: ${ITEMS[id].name.toLowerCase()}${n > 1 ? `, ${n} парчиња` : ''}`);
    }
  }
}
/** Am I the photographer? */
const press = () => isPress(lookFor(me.name, me.look));
/** Where I look, on the map. */
const ahead = (): [number, number] => { const v = deep(); if (v) return [-Math.sin(v.yaw), -Math.cos(v.yaw)]; const a = others.get(myId)?.body.angle ?? 0; return [Math.sin(a), Math.cos(a)]; };
const finder = new Finder({
  ready: () => { if (me.car !== null || jailed) { toast(jailed ? 'Не тука внатре' : 'Прво излези од колата'); return false; } closePanels(); if (!atlasBox.hidden) closeAtlas(); if (mobile.open) mobile.back(); return true; },
  shoot: (timer) => { const [dx, dy] = ahead(); me.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 2 : 1) : dy > 0 ? 0 : 3; if (me.table === null) net.send({ t: 'move', x: me.x, y: me.y, d: me.dir, m: me.moving }); net.send({ t: 'deed', what: timer ? 'timer' : 'photo', dx, dy }); if (!timer) shoot.press(dx, dy, !deep()); },
  zoom: (step) => { const v = deep(); if (v) v.zoom(step > 0 ? 0.8 : 1.25); else zoomBy(step); },
}, touch);
function peering() {
  finder.offer(playing && (press() || shoot.lens) && me.car === null && !jailed); const v = deep(); if (v && !!v.lens !== finder.open) v.peer(finder.open);
  if (finder.open) { const [dx, dy] = ahead(); shoot.aim(dx, dy, !v); finder.tell(v?.lens ?? 1, inPicture({ id: myId, x: me.x, y: me.y }, dx, dy, [...others.values()].filter((o) => o.car == null).map((o) => ({ id: o.id, x: o.body.x, y: o.body.y }))).length); }
}
let snapping = false;
/** Everything on the screen, as one picture to keep. */
function develop(flat: boolean) {
  const mine = finder.open;
  const gl = $<HTMLCanvasElement>('#world'), w = Math.min(1600, canvas.width), h = Math.round((w * canvas.height) / canvas.width), cv = Object.assign(document.createElement('canvas'), { width: w, height: h }), c = cv.getContext('2d')!;
  if (!flat) c.drawImage(gl, 0, 0, w, h);
  if (flat || !mine) c.drawImage(canvas, 0, 0, w, h); // no names on a photographer's picture
  if (mine) { const im = c.getImageData(0, 0, w, h); graded(im.data, finder.grade); c.putImageData(im, 0, 0); }
  c.font = `600 ${Math.round(h / 28)}px "Rubik Variable", sans-serif`; c.textAlign = 'right'; c.lineWidth = 4; c.strokeStyle = '#16101c'; c.fillStyle = '#ffe57a';
  const when = `${press() ? `© ${PRESS_WORD} · ` : ''}Пролет, ${dateOf(new Date())}`; c.strokeText(when, w - 14, h - 14); c.fillText(when, w - 14, h - 14);
  const url = cv.toDataURL('image/jpeg', 0.9);
  $<HTMLImageElement>('#photo-img').src = url; $<HTMLAnchorElement>('#photo-save').href = url; $('#photo').hidden = false;
}
$('#photo-close').addEventListener('click', () => { $('#photo').hidden = true; });
/** Guitars follow the clock, so they are always together; the closest one is the loudest. */
let strummed = 0;
function strum() {
  const now = Date.now(); let loud = 0, side = 0;
  for (const p of others.values()) if ((p.hand === GUITAR || friends.dancing(p.id)) && p.car == null) { const [l, s] = from(p.body.x, p.body.y, 18); if (l > loud) { loud = l; side = s; } }
  if (!loud) { strummed = 0; return; }
  if (!strummed || strummed < now - 500) strummed = now;
  if (strummed > now + 200) return;
  for (const n of notes(strummed, now + 400)) sound.effect(`string${Math.round(n.hz)}`, (rate) => pluck(rate, n.hz), loud * (n.strong ? 0.3 : 0.2), side, (n.at - now) / 1000);
  strummed = now + 400;
}

/* ---------- The bartender at the bar, and the Christmas market ---------- */

function talkToBartender() {
  if (ask.open) return ask.close();
  const j = waiter.bartender, say = (what: Say) => { net.send({ t: 'move', x: me.x, y: me.y, d: me.dir, m: false }); net.send({ t: 'say', what }); };
  stopWalking(); closePanels();
  ask.show(j.name, `Здраво, ${me.name}! Што можам да направам за тебе?`, face(BARTENDER), [
    { text: SAY.hi, note: 'Само поздрав', run: () => say('hi') },
    { text: SAY.table, note: 'Има ли маса за тројца?', run: () => say('table') },
    work.job ? { text: 'Доста за денес', note: 'Престани со работа', run: () => net.send({ t: 'quit' }) } : { text: 'Има ли работа?', note: `Служи гости: ${payOf('waiter')} ден, а за одлично и повеќе`, run: () => { net.send({ t: 'move', x: me.x, y: me.y, d: me.dir, m: false }); net.send({ t: 'work', k: 'waiter' }); } },
    ...(work.job ? [] : [{ text: 'Достава', note: 'Носи храна низ градот: колку подалеку, толку повеќе', run: () => { asked(); net.send({ t: 'work', k: 'deliver' }); } }]),
    { text: 'За понеси', note: 'Нешто за носење', run: takeaway, stay: true },
    { text: 'Што има вечерва?', note: 'Караоке, квиз, томбола, журка. Почни сега или најави', run: () => pub.menu(), stay: true },
    ...(APP ? [] : [{ text: 'Радио', note: 'Смени ја музиката', run: openStations }]),
  ], me);
}
/** What there is to do at the police station. Nobody is shown behind the counter: a voice answers from the duty room. */
function police(d: NonNullable<ReturnType<typeof spotAt>>): Use {
  const use = (label: string, run: () => void): Use => ({ label, tap: `Допри: ${label.toLowerCase()}`, x: d.x, y: d.y, hint: !ask.open, run: () => { if (ask.open) return ask.close(); stopWalking(); closePanels(); sound.unlock(); run(); } });
  const answer = (text: string, note: string, reply: string) => ({ text, note, stay: true, run: () => ask.say(reply) });
  if (d.what === 'cell') return use(shut.has(d.cell) ? 'Отвори ја ќелијата' : 'Затвори ја ќелијата', () => { sound.effect('gate', fx.jingle, 0.25); if (!shut.delete(d.cell)) { shut.add(d.cell); toast('Зад решетки си. Среќа што го имаш клучот: со E излегуваш.'); } });
  if (d.what === 'ticket') return use('Земи број', () => { ticket++; toast(`Твојот број е ${ticket}. На ред е: ${ticket - 1}.`); });
  if (d.what === 'booth') return use('Пријави се на портирница', () => ask.show('Пријавница', 'Добар ден. По каков повод?', null, [
    answer('На шалтер', 'До шалтерот', 'Низ главната врата, шалтерот е право напред.'),
    answer('За документи', 'За документи', 'Низ главната врата, па лево. Земи број.'),
    answer('Само гледам', 'Само гледам', 'Гледај колку сакаш. Внимавај на цвеќињата.'),
  ], me));
  if (d.what === 'board') return use('Прочитај ја огласната табла', () => ask.show('Важни броеви', '192 полиција, 193 пожарна, 194 брза помош, 112 за секоја итна состојба.', null, [{ text: 'Во ред', note: 'Јасно', run: () => {} }], me));
  return use('Заѕвони', () => { sound.effect('bell', fx.jingle, 0.5); ask.show('Дежурна служба', `Добар ден, ${me.name}. Како можеме да помогнеме?`, null, [
    answer('Изгубив нешто', 'Изгубив нешто', 'Кај изгубени работи имаме: три чадори, една ракавица и клучеви. Ништо твое?'),
    answer('Сакам да пријавам', 'Сакам да пријавам нешто', 'Запишано, со датум и час. Благодариме што пријави.'),
    answer('Серџо лае', 'Серџо пак лае', 'Знаеме. Цел град знае. Дај му нешто вкусно.'),
    { text: 'Довидување', note: 'Пријатно', run: () => {} },
  ], me); });
}
let ticket = 41;
/** Always in front of his taxi at the bus station, always with a cigarette. The game's own body, nobody's portrait. */
const CABBIE = { id: 'cabbie', name: 'Мика', outfit: { look: [1, 3, 0, 5, 3, 0, 0, 0] as Look, camo: true }, x: DRIVER_AT.x, y: DRIVER_AT.y, heading: 1 as const, angle: DRIVER_AT.angle, smoking: true };
/** Has a coffee in front of the café at the fuel station, sip by sip. */
const BAZHO = { id: 'bazho', name: 'Бажо Мајсторо', outfit: { look: [1, 0, 0, 5, 0, 1, 0, 0] as Look }, x: COFFEE_AT[0] + OX, y: COFFEE_AT[1] + OY, heading: 4 as const, angle: Math.PI };
/** Always sits on the chair in front of Green Hub. */
const GOKA = { id: 'goka', name: 'Гока Шарк', outfit: { look: [1, 0, 0, 4, 1, 0, 0, 0] as Look, wear: JACKET }, x: GREENHUB_SEAT[0] + OX, y: GREENHUB_SEAT[1] + OY, heading: 0 as const, angle: 0 };
/** Stands across from the photo shop on ул. Димитар Влахов. */
const CLAUS = { id: 'claus', name: 'Дедо Мраз', outfit: { look: [0, 0, 6, 0, 5, 1, 0, 0] as Look, wear: SANTA, fat: true, claus: true }, x: CLAUS_AT.at[0] + OX, y: CLAUS_AT.at[1] + OY, heading: 6 as const, angle: Math.PI - CLAUS_AT.looks };
/** Drives the town's own patrol car: the name is over it whenever it is out after somebody. */
const OFFICER_NAME = 'Мартин Нацов', POST = townCars()[CHASER], onDuty = (c: { x: number; y: number }) => Math.hypot(c.x - POST.x, c.y - POST.y) > 2;
const HIS_TAXI = { id: -1, ...TAXI_AT, color: STICKERS, names: '', mine: false, talking: false, lights: false };
/* ---------- the police ---------- */

/** Until when I sit in the cell. */
let jailed = 0;
function locked(left: number, x: number, y: number) {
  const was = jailed; jailed = left ? performance.now() + left : 0;
  if (!left) { shut.delete(JAIL); if (was) sound.effect('gate', fx.jingle, 0.25); return; }
  leaving = null; closePanels(); stopWalking(); shut.add(JAIL); Object.assign(me, { x, y, vx: 0, vy: 0, moving: false }); others.get(myId)?.body.place(x, y); sound.effect('gate', fx.jingle, 0.35);
  toast(`Зад решетки поради брзо возење. На слобода си за ${Math.ceil(left / 1000)} секунди.`);
}
const inPatrol = () => me.car === PATROL.id && me.carSeat === 0;
let honked = 0;
/** The key and the button of the siren are the horn on a moped. */
const onMoped = () => me.car !== null && isMoped(cars.get(me.car)?.color), riding = () => me.carSeat === 0 && (onMoped() || wedding.honks(me.car));
function toggleSiren() { if (riding()) { const t = performance.now(); const feast = wedding.honks(me.car); if (t - honked < (feast ? 1100 : 450)) return; honked = t; sound.unlock(); sound.effect(feast ? 'honk' : 'beep', feast ? honk : beep, 0.3, 0); net.send({ t: 'horn' }); return; } if (inPatrol()) net.send({ t: 'siren', on: !others.get(myId)?.siren }); }
/** One round of the wail after the other, louder the closer the patrol car is. */
let wailed = 0, horned = false;
function sirens(now: number) {
  const on = [...others.values()].find((p) => p.siren), button = $('#s-siren'), horn = riding(), mine = inPatrol() || horn; if (horn !== horned) { horned = horn; icon('#s-siren', horn ? hornIcon() : sirenIcon()); button.setAttribute('aria-label', horn ? 'Свирка' : 'Сирена'); }
  if (button.hidden === mine) button.hidden = !mine; button.classList.toggle('on', !!others.get(myId)?.siren);
  const town = cars.get(CHASER), chasing = town && Math.abs(town.v) > 0.5 ? town : null;
  if ((!on && !chasing) || now < wailed) return;
  const [l, s] = on?.id === myId ? [0.55, 0] : from((on?.body ?? chasing!).x, (on?.body ?? chasing!).y, 130); wailed = now + WAIL; sound.effect('siren', wail, l * 0.3, s);
}
function takeaway() {
  ask.show(waiter.bartender.name, 'Што да ти направам за носење?', face(BARTENDER), DRINKS.slice(0, TO_GO).map((name, i) => ({ text: name, note: `${work.purse ? priceOf(i, work.purse.xp, work.purse.usual) : PRICES[i]} ден`, icon: thing(`menu${i}`), run: () => {
    togo = true;
    waiter.bartender.togo(performance.now(), i, () => { togo = false; if (atBar(me.x, me.y, 0.8) && me.table === null) net.send({ t: 'takeaway', drink: i }); });
  } })), me);
}
/** The server took the money: it is in the bag. */
function bought(id: ItemId) {
  const it = ITEMS[id] as Item; bag.add(id); sound.effect('coins', fx.coins, 0.4);
  if (ask.open) ask.say(`Повели! ${it.name} е во торбата${touch ? '' : ' (Q)'}. Имаш ${bag.coins} ден.`);
  if (it.hand && !me.hand && !handsFull({ table: me.table, car: me.car, leash: !!others.get(myId)?.leash }, it.hand)) net.send({ t: 'hand', hand: it.hand });
}

/* ---------- money, levels and work ---------- */

const bins = parkBins(world);
const work = new Work(world, () => net.send({ t: 'quit' }));
/** The bartender is making what a guest of mine ordered. */
let serving = false;
function doJob() {
  const j = work.job; if (!j) return; if (j.picks) return career.choose(j);
  const go = () => { net.send({ t: 'move', x: me.x, y: me.y, d: me.dir, m: false }); net.send({ t: 'work' }); };
  if (j.drink === undefined || j.left !== undefined) return go();
  if (serving) return;
  serving = true; waiter.bartender.togo(performance.now(), j.drink, () => { if (serving && work.job === j) go(); serving = false; });
}
/** Where a free thing of this kind is, shown on the map. */
function guide(name: string, x: number, y: number) { closePanels(); stopWalking(); openAtlas(); atlas.show(x, y); askTravel(x, y, name); }
const career: Career = new Career({
  touch, me, ask, purse: () => work.purse, job: () => work.job, people: () => awake().filter((p) => p.id !== myId).map((p) => ({ id: p.id, name: p.name, level: p.level ?? 1 })), send: (m) => net.send(m), toast,
  still: () => { stopWalking(); closePanels(); }, jobs: () => openWork(), hint: (h) => work.point(h), sound: (what) => { sound.unlock(); if (what === 'up') sound.effect('jingle', fx.jingle, 0.6); else if (what === 'coins') sound.effect('coins', fx.coins, 0.4); else sound.effect('thump', fx.thump, 0.25); }, more: () => shifts.page(), crew: { line: (c, locked) => crews.line(c, locked), page: (back) => crews.page(back), see: () => crews.see(), close: () => crews.close() },
});
const crews: CrewBox = new CrewBox({
  hud: $('#hud'), me, ask, send: (m) => net.send(m), still: () => { stopWalking(); closePanels(); }, open: () => career.open('crew'), redraw: () => career.redraw(), shown: () => career.crews, rank: (c) => career.rank(c), sound: (what) => { sound.unlock(); if (what === 'bad') sound.effect('thump', fx.thump, 0.25); else sound.effect('jingle', fx.jingle, 0.3); },
  go: (p) => { document.querySelector<HTMLDialogElement>('#career')?.close(); const icon = ({ prolet: 'cup', kitchen: 'pan', courier: 'box', setek: 'crate', barber: 'scissors', mechanic: 'wrench', town: 'leaf', police: 'shield', taxi: 'taxi' } as const)[p]; whatToDo()?.rows.work.find((r) => r.icon === icon)?.run(); },
});
const mountain = new Ponikva($('#hud'), {
  me, id: () => myId, others, touch, send: (m) => net.send(m), here: () => net.send({ t: 'move', x: me.x, y: me.y, d: me.dir, m: false }), toast, info: (text) => info(text), coins: () => work.purse?.coins ?? 0, near: () => near !== null, asking: () => busyPanel() || ask.open,
  put: (x, y, d, angle) => { leaving = null; crossing = undefined; stopWalking(); closeAtlas(); closePanels(); Object.assign(me, { x, y, dir: d, vx: 0, vy: 0, moving: false }); const b = others.get(myId)?.body; if (b) { b.place(x, y); b.angle = angle; } solid?.behind(angle); lookedAt = -1e9; },
  park: (car, x, y, a) => { const c = cars.get(car); if (c) { Object.assign(c, { x, y, a, v: 0 }); c.glide.clear(); carSentV = 0; } }, speed: () => cars.get(me.car ?? -1)?.v ?? 0, ask: (title, text, choices) => { stopWalking(); closePanels(); ask.show(title, text, null, choices, me); },
  avoid: (x, y) => { for (const c of cars.values()) if (Math.abs(c.x - x) < 3 && Math.abs(c.y - y) < 3 && inCar(c, x, y, 0.35) && !inCar(c, me.x, me.y, 0.35)) return true; return false; },
  sound: (name, make, x, y, loud, after = 0) => { const [l, s] = from(x, y, 24); sound.effect(name, make, l * loud, s, after); }, burst: (b) => { bursts.push(b); }, climb: async () => { if (wantSolid && solid) await solid.climb(); else map2d(); }, facing: () => others.get(myId)?.body.angle ?? 0, night: () => night,
  crash: (v) => { sound.effect('thump', fx.thump, Math.min(0.9, v / 10), 0); if (touch) navigator.vibrate?.(Math.min(90, v * 8)); if (!calm.matches) jolt(Math.min(6, v * 0.6)); },
});
const shifts: Shifts = new Shifts({
  hud: $('#hud'), touch, me, ask, level: () => work.level, rank: (c) => career.rank(c), apron: () => others.get(myId)?.apron, send: (m) => net.send(m), still: () => { stopWalking(); closePanels(); if (sheet) showSheet(false); }, redraw: () => career.redraw(),
  sound: (what) => { sound.unlock(); if (what === 'bad') sound.effect('thump', fx.thump, 0.25); else sound.effect('coins', fx.coins, what === 'tick' ? 0.06 : what === 'good' ? 0.14 : 0.2); },
}); // before the kitchen: its keys come first
const meals = new Order({ hud: $('#hud'), me, ask, coins: () => work.purse?.coins ?? 0, send: (m) => net.send(m), toast, still: () => { stopWalking(); closePanels(); }, sound: () => { sound.unlock(); sound.effect('coins', fx.coins, 0.2); } });
const kitchen = new Kitchen($('#hud'), {
  touch, me, free: () => !work.job && !others.get(myId)?.leash && chairs.held(myId) === undefined, send: (m) => net.send(m), here: () => asked(), still: () => { stopWalking(); closePanels(); }, info: (text) => info(text), sound: (name, make, loud, after = 0) => sound.effect(name, make, loud, 0, after), unlock: () => sound.unlock(), burst: (b) => { bursts.push(b); },
});
const trade: Counter = new Counter($('#hud'), {
  touch, me, id: () => myId, others, level: () => work.level, grows: (c) => career.grows(c), free: () => !work.job && !others.get(myId)?.leash && chairs.held(myId) === undefined, send: (m) => net.send(m), here: () => asked(), still: () => { stopWalking(); closePanels(); if (sheet) showSheet(false); }, toast, guide,
  hair: (h) => { me.look = withHair(me.look, h); save(); }, sound: (name, make, loud, after = 0) => sound.effect(name, make, loud, 0, after), unlock: () => sound.unlock(),
});
const stage: Stage = {
  hud: $('#hud'), touch, me, id: () => myId, others, level: () => work.level, working: () => !!work.job || kitchen.open || trade.open, send: (m) => net.send(m), here: () => asked(), still: () => { stopWalking(); closePanels(); if (sheet) showSheet(false); }, toast, info: (text) => info(text), guide, taxi: () => whatToDo()?.rows.work.find((r) => r.icon === 'taxi')?.run(),
  put: (x, y) => { leaving = null; crossing = undefined; stopWalking(); Object.assign(me, { x, y, vx: 0, vy: 0, moving: false }); others.get(myId)?.body.place(x, y); }, sound: (name, make, x, y, loud, after = 0) => { const [l, s] = from(x, y, 18); sound.effect(name, make, l * loud, s, after); }, burst: (b) => { bursts.push(b); },
};
/** Two who marry, and everybody who comes. */
const wedding: Wedding = new Wedding({ ...stage, me, others, put: (x, y, d) => { stage.put(x, y); me.dir = d; solid?.behind([0, -Math.PI / 2, Math.PI / 2, Math.PI][d]); }, coins: () => work.purse?.coins ?? 0, ask: (title, text, choices) => ask.show(title, text, null, choices, me), way: (x, y) => wayTo(x, y), car: (id) => { const c = cars.get(id); return c && carAt(c, performance.now()); }, playing: () => playing });
const evening = new Evening(stage), shoot: Shoot = new Shoot({
  ...stage, ask, rank: () => career.rank('photo'), press: () => press(), grows: () => career.grows('photo'), clock: () => evening.clock, camera: () => finder.toggle(), open: () => finder.open, ignores: (id) => friends.ignores(id), spot: (x, h, y) => { const v = deep(), k = (TILE * renderer.scale) / dpr; return v ? v.spot(x, h, y) : [(x - view[0]) * k, (y - h * 0.9 - view[1]) * k]; },
  people: () => awake().filter((p) => p.id !== myId && p.car == null).map((p) => ({ id: p.id, name: p.name, x: p.body.x, y: p.body.y })),
});
const online: Online = new Online({
  hud: $('#hud'), touch, me, ask, purse: () => work.purse, send: (m) => net.send(m), toast, still: () => { stopWalking(); closePanels(); if (sheet) showSheet(false); }, guide,
  sound: (what) => { sound.unlock(); if (what === 'bad') sound.effect('thump', fx.thump, 0.25); else sound.effect('coins', fx.coins, what === 'new' ? 0.2 : 0.08); },
});
const todo = new Todo(), JOBS: Record<Job['k'], string> = { waiter: 'Келнер', deliver: 'Достава', clean: 'Чист парк', dog: 'Прошетка со Серџо', taxi: 'Такси', police: 'Полиција', race: 'Трка', event: 'Помош на плоштадот', photo: 'Фотограф' };
const byWay = <P>(list: P[], at: (p: P) => { x: number; y: number }) => [...list].sort((a, b) => Math.hypot(at(a).x - me.x, at(a).y - me.y) - Math.hypot(at(b).x - me.x, at(b).y - me.y))[0];
const law: LawBox = new LawBox({
  send: (m) => net.send(m), toast, still: () => { stopWalking(); closePanels(); }, purse: () => work.purse, people: () => awake().filter((p) => p.id !== myId).map((p) => ({ id: p.id, name: p.name })), playing: () => playing,
  put: (x, y) => { leaving = null; crossing = undefined; stopWalking(); Object.assign(me, { x, y, vx: 0, vy: 0, moving: false }); others.get(myId)?.body.place(x, y); }, park: () => { const b = [...bins].sort((p, q) => Math.hypot(p.x - me.x, p.y - me.y) - Math.hypot(q.x - me.x, q.y - me.y))[0]; guide('канта во паркот', b.x, b.y + 1); },
  sound: (what) => { sound.unlock(); if (what === 'coins') sound.effect('coins', fx.coins, 0.4); else if (what === 'gate') sound.effect('gate', fx.jingle, 0.3); else sound.effect('thump', fx.thump, 0.25); },
});
const goods: GoodsBox = new GoodsBox({ touch, me, purse: () => work.purse, send: (m) => net.send(m), here: () => asked(), still: () => { stopWalking(); closePanels(); }, guide, season: (s) => field3?.season(s), sale: () => firms.open() });
const firms: Firms = new Firms({ crew: (id) => { document.querySelector<HTMLDialogElement>('#firms')?.close(); crews.look(id); }, goods: (id) => goods.strip(id), touch, me, people: () => awake().filter((p) => p.id !== myId).map((p) => ({ id: p.id, name: p.name })), purse: () => work.purse, send: (m) => net.send(m), toast, still: () => { stopWalking(); closePanels(); }, guide, signs: (l) => signs3?.signs(l), sound: (what) => { sound.unlock(); if (what === 'coins') sound.effect('coins', fx.coins, 0.4); else sound.effect('thump', fx.thump, 0.25); } });
const street: StreetBox = new StreetBox($('#hud'), {
  touch, timing, me, send: (m) => net.send(m), toast, still: () => { stopWalking(); closePanels(); }, purse: () => work.purse, wheel: () => (me.car !== null && me.carSeat === 0 ? cars.get(me.car) ?? null : null), way: (x, y) => wayTo(x, y),
  grid: (car, x, y, a) => { const c = cars.get(car); if (!c) return; Object.assign(c, { x, y, a, v: 0 }); slide = rolling(); shove.x = shove.y = 0; me.x = x; me.y = y; lookedAt = -Infinity; }, go: (x, y, name) => (me.car === null ? guide(name, x, y) : work.point({ text: `Старт: ${name}`, x, y })),
  fast: () => { const c = byWay([...cars.values()].filter((q) => !isTraffic(q.id) && engineOf(q.color).class === 'fast' && !riders(q.id).length && !ownedBy.has(q.id)), (q) => q); if (c) guide('брзата кола', c.x, c.y); else toast('Сите брзи коли се зафатени'); },
  sound: (what) => { sound.unlock(); if (what === 'tick' || what === 'bad' || what === 'lose') sound.effect('thump', fx.thump, what === 'tick' ? 0.5 : 0.35); else if (what === 'gate') sound.effect('coins', fx.coins, 0.12); else sound.effect('jingle', fx.jingle, 0.5); },
});
const homes: Homes = new Homes({
  touch, hud: $('#hud'), world, ask, me, purse: () => work.purse, people: () => awake().filter((p) => p.id !== myId).map((p) => ({ id: p.id, name: p.name })), send: (m) => net.send(m), toast, still: () => { stopWalking(); closePanels(); if (sheet) showSheet(false); }, guide, sit,
  put: (x, y) => { leaving = null; crossing = undefined; stopWalking(); Object.assign(me, { x, y, vx: 0, vy: 0, moving: false, table: null, seat: null, dir: 3 }); others.get(myId)?.body.place(x, y); if (inHome(x, y)) solid?.behind(Math.PI); fade(); },
  room: (r) => homes3?.room(r), free: (table, seat) => ![...others.values()].some((p) => p.table === table && p.seat === seat),
  sound: (what) => { sound.unlock(); if (what === 'coins') sound.effect('coins', fx.coins, 0.4); else if (what === 'ring') sound.effect('jingle', fx.jingle, 0.4); else sound.effect('thump', fx.thump, what === 'door' ? 0.35 : 0.15); },
});
/** The green market, and whoever makes ајвар somewhere. */
const ajvar: Ajvar = new Ajvar($('#hud'), {
  touch, world, me, id: () => myId, others, look: () => others.get(myId)?.body.angle ?? [0, -Math.PI / 2, Math.PI / 2, Math.PI][me.dir], free: () => !work.job && !kitchen.open && !trade.open && !others.get(myId)?.leash && chairs.held(myId) === undefined, has: (id) => bag.has.get(id) ?? 0, coins: () => bag.coins, owner: () => goods.supplies,
  send: (m) => net.send(m), here: () => asked(), still: () => { stopWalking(); closePanels(); if (sheet) showSheet(false); }, toast, guide, sound: (name, make, loud) => { sound.unlock(); sound.effect(name, make, loud); }, shows: (l) => market3?.stoves(l),
});
/** Events people plan in Пролет, and the calendar of the town. */
const agenda: Agenda = new Agenda({
  touch, playing: () => playing, calm: () => !me.call && !work.job && !kitchen.open && !trade.open && !ajvar.open && !street.racing && !mobile.open && !document.querySelector('dialog[open]') && !sheet, inside: () => inBar(me, 1), there: () => [...others.values()].filter((p) => p.id !== myId && !p.asleep && inBar(p, 1)).map((p) => ({ id: p.id, name: p.name })), coins: () => work.purse?.coins ?? 0,
  send: (m) => net.send(m), go: () => { mobile.close(); pub.go(); }, still: () => { stopWalking(); closePanels(); if (sheet) showSheet(false); }, toast, special: () => { const e = council.now?.event; return e ? { day: e[1], name: EVENTS[e[0]].name, about: EVENTS[e[0]].about } : null; }, week: () => pub.champions(), ding: () => sound.effect('fanfare', fanfare, 0.25, 0),
});
/** Quiz and karaoke in Пролет. A singer's microphone opens in their own tap, and is afterwards as it was before. */
let sang: { mic: boolean; want: boolean } | null = null;
const pub: QuizNight = new QuizNight($('#hud'), {
  touch, world, me, id: () => myId, others, playing: () => playing, quiet: (id) => muted.has(id) || safety.has(id), free: () => !work.job && !kitchen.open && !trade.open && !ajvar.open && !others.get(myId)?.leash && chairs.held(myId) === undefined,
  send: (m) => net.send(m), here: () => { if (me.car === null) asked(); }, still: () => { stopWalking(); closePanels(); if (sheet) showSheet(false); }, toast, guide, asks: (title, text, choices) => ask.show(title, text, null, choices, me),
  sound: (name, make, x, y, loud) => { const [l, s] = from(x, y, 26); sound.effect(name, make, Math.max(l, 0.35) * loud, s); }, ding: (name, make, loud, after) => { sound.effect(name, make, loud, 0, after); }, burst: (b) => { bursts.push(b); }, audio: () => sound.context, town: () => ambient.volume, shows: (b) => stage3?.show(b), agenda, put: (x, y, d) => { stage.put(x, y); me.dir = d; solid?.behind([0, -Math.PI / 2, Math.PI / 2, Math.PI][d]); }, stand: () => { if (me.car !== null) { toast('Прво излези од колата'); return false; } if (me.table !== null) { toast('Прво стани од столот'); return false; } return true; }, ordered: () => { if (me.drink === null) waiter.known({ id: myId, name: me.name, table: me.table, x: me.x, y: me.y, drink: null }); }, looks: (a) => { if (!navigator.webdriver) solid?.behind(a); },
  mic: {
    open: async () => { sound.unlock(); if (micBusy || (!me.mic && voiceless())) return false; const was = { mic: me.mic, want: wantMic }; if (!me.mic) { micBusy = true; const ok = await getMic(); micBusy = false; if (!ok) return false; toldNear = true; setMic(true); } sang = was; void sound.track?.applyConstraints({ echoCancellation: true, noiseSuppression: false, autoGainControl: true }).catch(() => {}); return true; },
    back: () => { if (!sang) return; const was = sang; sang = null; void sound.track?.applyConstraints({ echoCancellation: true, noiseSuppression: true, autoGainControl: true }).catch(() => {}); if (!was.mic && me.mic && !me.call) { setMic(false); wantMic = was.want; } },
  },
});
renderer.under = (c, tile) => { if (homes.under(c, tile)) return true; goods.under(c, tile); ajvar.under(c, tile); pub.under(c, tile); return false; };
/** The mayor, the vote, what the town builds, and its chest. */
const council: Council = new Council({ purse: () => work.purse, town: () => town, send: (m) => net.send(m), still: () => { stopWalking(); closePanels(); }, guide, stands: (m) => projects3?.show(m), coins: () => { sound.unlock(); sound.effect('coins', fx.coins, 0.4); } });
function openWork() {
  if (todo.open) return todo.close();
  stopWalking(); closePanels(); if (work.purse) todo.show(whatToDo);
}
/** Everything there is to do, in three groups. */
function whatToDo(): Sheet | null {
  const p = work.purse; if (!p) return null; const bar = { x: OX + 7.5, y: OY + 2.5 }, mine = (c: CareerId) => career.grows(c), d = dayOf(Date.now()), n = today?.d === d ? today.n : [0, 0, 0], done = todays(d).filter((k, i) => n[i] >= k.n).length;
  return {
    level: work.shown, title: titleOf(work.shown), coins: p.coins, part: toNext(pageXp(p)), left: work.shown < LEVELS.length ? `уште ${LEVELS[work.shown] - pageXp(p)} до ниво ${work.shown + 1}` : 'највисоко ниво', face: turning(work.shown, career.founder, p.turn), bills: p.bills ?? [], career: () => career.open(), pay: () => net.send({ t: 'pay', what: 'bills' }),
    job: work.job ? { name: JOBS[work.job.k], stop: () => net.send({ t: 'quit' }) } : null,
    rows: {
      work: [
        ...[evening.row()].filter((r) => r !== null),
        { icon: 'cup', name: 'Келнер', about: 'Послужи ги гостите', tag: `${payOf('waiter')} ден`, mine: mine('prolet'), run: () => guide('шанкот', bar.x, bar.y) },
        { icon: 'pan', name: 'Кујна', about: 'Тргни од оган навреме', tag: `од ${Math.round(DISHES[0].min * 100)} ден`, mine: mine('kitchen'), run: () => guide('кујната во Пролет', STOVE.x, STOVE.y) },
        { icon: 'box', name: 'Достава', about: 'Однеси топла храна', tag: 'од 50 ден', mine: mine('courier'), run: () => guide('шанкот', bar.x, bar.y) },
        { icon: 'leaf', name: 'Чист парк', about: 'Собери го отпадот', tag: `${payOf('clean')} ден`, mine: mine('town'), run: () => { const b = byWay(bins, (q) => q); guide('канта во паркот', b.x, b.y + 1); } },
        { icon: 'paw', name: 'Серџо', about: 'Прошетај го низ паркот', tag: `${payOf('dog')} ден`, mine: mine('town'), run: () => guide('Серџо', dog.x, dog.y) },
        { icon: 'shield', name: 'Полиција', about: 'Повици и брзи возачи', tag: `до ${LAW.most} ден`, from: OFFICER, mine: mine('police'), run: () => { const c = cars.get(PATROL.id)!; if (riders(PATROL.id).length) toast('Некој веќе е во патрола'); else guide('полициската кола', c.x, c.y); } },
        { icon: 'taxi', name: 'Такси', about: 'Вози без удари', tag: 'од 80 ден', from: DRIVER, mine: mine('taxi'), run: () => { const c = byWay([...cars.values()].filter((q) => q.color === TAXI && !riders(q.id).length), (q) => q); if (c) guide('таксито', c.x, c.y); else toast('Сите таксија моментално се зафатени'); } },
        { icon: 'laptop', name: 'Онлајн', about: 'На маса, со свој лаптоп од Сетек', mine: mine('it'), run: () => guide('Сетек', SHOP.x, SHOP.y) },
        shoot.row(), ...trade.rows(),
      ],
      fun: [
        agenda.row(), wedding.row(), ajvar.row(),
        { icon: 'fish', name: 'Риболов', about: 'Фати риба и продај ја', run: () => { const f = byWay([...FISHING], (q) => ({ x: q.at[0] + OX, y: q.at[1] + OY })); guide('место за риболов', f.at[0] + OX, f.at[1] + OY); } },
        { icon: 'flag', name: 'Трки', about: 'Со кола, против часовникот', tag: `до ${MEDALS[0].den} ден`, run: openRaces },
        { icon: 'moon', name: 'Ноќни трки', about: street.meets ? 'Влог, полиција, голема награда' : 'Од 20 до 4 часот', tag: street.meets ? 'вечерва' : undefined, from: CLASSES[0][0], run: () => street.open() },
      ],
      town: [
        { icon: 'tasks', name: 'Задачи за денес', about: `За сите три уште ${ALL.den} ден`, tag: `${done} од 3`, run: openTasks },
        ...(me.car === null ? [{ icon: 'taxi', name: 'Викни такси', about: 'Доаѓа вистински возач', run: callTaxi } as Row] : []),
        { icon: 'shop', name: 'Мои места', about: 'Свој бизнис, удели и работа', from: 12, run: () => firms.open() },
        { icon: 'home', name: 'Дома', about: 'Соба, стан и гости', from: ROOM.level, tag: homes.tag, run: () => homes.open() },
        { icon: 'car', name: 'Гаража', about: p.car === undefined ? 'Купи своја кола' : nameOf(p.car), run: openGarage },
        ...(town ? [{ icon: 'coins', name: 'Каса на градот', about: 'Пијалаци, проекти и избори', tag: `${town.coins} од ${town.goal}`, run: () => council.open() } as Row] : []),
      ],
    },
  };
}
let town: Town | null = null;
/* ---------- fishing, races, the things of the day, and a car of my own ---------- */
let rod: 'cast' | 'bite' | null = null;
function fish() {
  sound.unlock(); if (rod) return net.send({ t: 'fish', do: 'pull' });
  const f = FISHING.find(({ at }) => Math.hypot(at[0] + OX - me.x, at[1] + OY - me.y) < FISH_REACH); if (!f) return;
  stopWalking(); me.dir = f.dir; asked(); net.send({ t: 'fish', do: 'cast' });
}
function fished(m: Extract<ServerMsg, { t: 'fish' }>) {
  if (m.is === 'cast') { rod = 'cast'; sound.effect('splash', fx.splash, 0.25); return info('Чекај да гризне, па влечи!'); }
  if (m.is === 'bite') { rod = 'bite'; sound.effect('splash', fx.splash, 0.5); navigator.vibrate?.(200); return toast('Гризе! Влечи!'); }
  rod = null;
  if (m.is === 'got') { const f = FISH[m.what]; sound.effect('splash', fx.splash, 0.45); return toast(alive(m.what) ? `${f.name}, ${m.kg} кг!${m.best ? ' Твој рекорд!' : ''}` : m.den ? `${f.name}. Барем реката е почиста.` : `${f.name}… Обиди се пак!`); }
  toast(m.is === 'early' ? 'Прерано! Чекај да гризне.' : m.is === 'late' ? 'Побегна! Повлечи побрзо.' : 'Ја собра прачката.');
}
function openRaces() {
  const best = work.purse?.laps ?? [], drives = me.car !== null && me.carSeat === 0;
  ask.show('Трки', drives ? 'Помини низ сите точки по ред. Времето тргнува од стартот. Држи Shift за побрзо.' : 'Прво седни зад волан, па избери трка.', null, RACES.map((r, n) => {
    const mine = best[n], first = town?.laps?.[n];
    return { text: `${r.name} · ${(r.metres / 1000).toFixed(1)} км`, note: `${mine ? `Твое: ${clockOf(mine)}${MEDALS[medalOf(r, mine)] ? `, ${MEDALS[medalOf(r, mine)].name}` : ''}` : r.about}. Злато: ${clockOf(r.limits[0])}${first ? `. Рекорд: ${first.name}, ${clockOf(first.ms)}` : ''}`, run: () => (me.car !== null && me.carSeat === 0 ? net.send({ t: 'race', n }) : toast('Прво седни зад волан, па избери трка.')) };
  }), me);
}
let today: Today | null = null;
function openTasks() {
  if (ask.open) return ask.close(); stopWalking(); closePanels();
  const d = dayOf(Date.now()), n = today?.d === d ? today.n : [0, 0, 0], list = todays(today && today.d > d ? today.d : d), done = list.filter((k, i) => n[i] >= k.n).length;
  ask.show(`Задачи за денес · ${done} од 3`, `За сите три добиваш уште ${ALL.den} ден. Утре има нови.`, null, list.map((k, i) => ({ text: `${n[i] >= k.n ? '✓ ' : ''}${k.text}`, note: n[i] >= k.n ? 'Завршено' : `${k.step ? `${n[i]} од ${k.n} m` : `${n[i]} од ${k.n}`} · ${k.den} ден`, run: () => {} })), me);
}
/** Whose each car is, by its number. */
const ownedBy = new Map<number, string>();
function openGarage() {
  if (ask.open) return ask.close(); stopWalking(); closePanels(); const mine = work.purse?.car, small = work.purse?.moped, lot = SHOWN[0], where = (moped: boolean) => { const id = [...ownedBy].find(([n, who]) => who === myId && isMoped(cars.get(n)?.color) === moped)?.[0]; return id === undefined ? undefined : cars.get(id); }, c = where(false), m = where(true);
  ask.show('Гаража', mine === undefined ? (small === undefined ? 'Уште немаш свое возило. Избери кола или мопед на плацот на Аутовелт.' : 'Имаш свој мопед. За кола, на плацот на Аутовелт има избор.') : `Твоја кола: ${nameOf(mine)}. Само ти можеш да ја возиш, а другите можат да се возат со тебе.`, null, [
    ...(mine === undefined ? [] : [{ text: 'Викни ја', note: 'Ќе те чека на најблиската улица', run: () => { asked(); net.send({ t: 'car', do: 'call' }); } }]),
    ...(c ? [{ text: 'Каде е?', note: 'Покажи ја на мапата', run: () => guide('твојата кола', c.x, c.y) }] : []),
    ...(small === undefined ? [] : [{ text: 'Викни го мопедот', note: 'Доаѓа сам на најблиската улица', run: () => { asked(); net.send({ t: 'car', do: 'call', moped: true }); } }]),
    ...(m ? [{ text: 'Каде е мопедот?', note: 'Покажи го на мапата', run: () => guide('твојот мопед', m.x, m.y) }] : []),
    { text: 'Аутовелт', note: mine === undefined ? `Кола од 1200 ден, мопед за ${MOPED_PRICE} ден` : small === undefined ? `Замени ја за друга, или земи и мопед за ${MOPED_PRICE} ден` : 'Замени ги за други', run: () => guide('Аутовелт', lot.x, lot.y + 4) },
  ], me);
}
function buyCar(n: number) {
  if (ask.open) return ask.close(); stopWalking(); closePanels(); const c = SHOWN[n], moped = isMoped(c.color), old = moped ? work.purse?.moped : work.purse?.car, back = tradeIn(old), price = Math.max(0, costOf(c.color) - back), have = work.purse?.coins ?? 0, name = nameOf(c.color);
  ask.show(`${name} · ${costOf(c.color)} ден`, moped ? `Лесен за паркинг, до ${Math.round(engineOf(c.color).top * 3.6)} km/h, за двајца. Имаш ли кола, и таа останува твоја.${old === undefined ? '' : ` За стариот мопед добиваш ${back} ден.`}` : `${engineOf(c.color).class === 'fast' ? 'Брза кола' : 'Сигурна кола за секој ден'}, до ${Math.round(engineOf(c.color).top * 3.6)} km/h.${old === undefined ? '' : ` За твојата ${nameOf(old)} добиваш ${back} ден.`}`, null, [
    { text: `Купи за ${price} ден`, note: moped && work.shown < MOPED_LEVEL ? `Од ниво ${MOPED_LEVEL}` : have < price ? `Имаш ${have} ден. Уште малку работа!` : moped ? 'Твој е, засекогаш' : 'Твоја е, засекогаш', run: () => { asked(); net.send({ t: 'car', do: 'buy', n }); } },
    { text: 'Само гледам', note: 'Затвори', run: () => {} },
  ], me);
}
const asked = () => net.send({ t: 'move', x: me.x, y: me.y, d: me.dir, m: false });
function giveTo(to: number) {
  if (ask.open) return ask.close();
  stopWalking(); closePanels(); const a = ASKERS[to];
  ask.show(a.name, a.say, null, [...GIFTS.map((den) => ({ text: `${den} ден`, note: den > (work.purse?.coins ?? 0) ? 'Немаш толку' : 'Дај', run: () => { asked(); net.send({ t: 'give', to, den }); sound.effect('coins', fx.coins, 0.4); } })), { text: 'Друг пат', note: 'Затвори', run: () => {} }], me);
}
function parked(place: string, den: number) {
  ask.show(`Паркинг · ${place}`, `Паркингот се плаќа: ${den} ден за десет минути. Има контрола, а казната е ${PARKING.ticket} ден.`, null, [
    { text: `Плати ${den} ден`, note: 'Плати паркинг', run: () => { net.send({ t: 'pay', what: 'parking' }); sound.effect('coins', fx.coins, 0.4); } },
    { text: 'Само минута', note: 'Ризикувај', run: () => {} },
  ], me);
}
function callTaxi() { ask.show('Такси', 'Каде? На возачот му плаќаш кога ќе стигнеш.', null, [...mountain.taxi(), ...STOPS.map(([name], to) => ({ text: name, run: () => { net.send({ t: 'move', x: me.x, y: me.y, d: me.dir, m: false }); net.send({ t: 'taxi', to }); } }))], me); }
$('#purse').addEventListener('click', () => { $('#purse').blur(); openWork(); });
$('#t-round').addEventListener('click', () => { $('#t-round').blur(); net.send({ t: 'round' }); });
/** Which way a place is, seen from how I look now: 0 is straight on. */
function wayTo(x: number, y: number) { const dx = x - me.x, dy = y - me.y, v = deep(), [rx, ry] = v?.steer(1, 0) ?? [1, 0], [ax, ay] = v?.steer(0, -1) ?? [0, -1]; return Math.atan2(dx * rx + dy * ry, dx * ax + dy * ay); }
/** The arrow in the box points where the goal is, the way I look now. */
function drawJob(now: number) {
  const j = work.job ?? work.hint; if (!j) return; work.aims(me.x, me.y, now);
  // Of the litter, whatever lies closest is next
  if (j.litter?.length) { const q = j.litter.reduce((a, b) => (Math.hypot(b.x - me.x, b.y - me.y) < Math.hypot(a.x - me.x, a.y - me.y) ? b : a)); j.x = q.x; j.y = q.y; }
  if (up(j.x) !== up(me.x)) return work.draw(now, null, 0);
  const dx = j.x - me.x, dy = j.y - me.y, l = Math.hypot(dx, dy), v = deep(), [rx, ry] = v?.steer(1, 0) ?? [1, 0], [fx_, fy] = v?.steer(0, -1) ?? [0, -1];
  work.draw(now, j.r === 0 || l < 1 ? null : Math.atan2(dx * rx + dy * ry, dx * fx_ + dy * fy), l);
}
/** The bartender is making me something. */
let togo = false;
function said(id: string, what: Say, line: number) {
  const p = others.get(id), now = performance.now(), j = waiter.bartender;
  if (p) { p.bubble = SAY[what]; p.bubbleUntil = now + 3000; }
  setTimeout(() => {
    if (what === 'hi') return j.hello(performance.now(), line);
    // A real answer: somewhere three chairs are free, inside if possible
    const taken = [...others.values(), ...regulars.list].map((q) => q.table), free = world.tables.filter((t) => !t.cafe && t.seats.length - taken.filter((x) => x === t.id).length >= 3).sort((a, b) => Number(a.smoke) - Number(b.smoke) || a.id - b.id)[0];
    j.tables(performance.now(), line, free?.name ?? null);
  }, 1100);
}
function shop(v: number) {
  if (ask.open) return ask.close();
  const stall = STALLS[v], clock = Date.now();
  stopWalking(); closePanels();
  ask.show(stall.name, `Имаш ${bag.coins} ден.${ajvar.says(v)}`, null, [...stall.sells.map(([id, usual]) => [id, priceNow(id, usual, clock)] as const).map(([id, price]) => ({ text: ITEMS[id].name, note: `${price} ден`, icon: itemIcon(id), stay: true, run: () => {
    const why = bag.cannot(id, price);
    if (why) return ask.say(why);
    sound.unlock(); net.send({ t: 'move', x: me.x, y: me.y, d: me.dir, m: false }); net.send({ t: 'buy', id });
  } })), ...ajvar.more(v)], me);
}

/* ---------- the wheel around somebody, see friends.ts ---------- */

const friends = new Friends($('#hud'), {
  world, touch, me, id: () => myId, others, send: (m) => net.send(m), here: () => asked(), still: () => { stopWalking(); closePanels(); if (sheet) showSheet(false); }, toast, info: (text) => info(text), coins: () => work.purse?.coins ?? 0, has: (id) => (bag.counted ? bag.has.get(id) ?? 0 : 0),
  stand: (x, y, d) => { Object.assign(me, { x, y, dir: d, vx: 0, vy: 0, moving: false }); others.get(myId)?.body.place(x, y); net.send({ t: 'move', x, y, d, m: false }); },
  spot: (x, h, y) => { const v = deep(), k = (TILE * renderer.scale) / dpr; return v ? v.spot(x, h, y) : [(x - view[0]) * k, (y - h * 0.9 - view[1]) * k]; },
  sound: (name, make, x, y, loud, after = 0) => { const [l, s] = from(x, y, 18); sound.effect(name, make, l * loud, s, after); }, burst: (b) => { bursts.push(b); },
  five: (id) => { const p = others.get(id); if (p) highFive(p); }, safety: { has: (id) => safety.has(id), block: (id, on) => safety.block(id, on), report: (id) => safety.report(id) }, muted: (id) => muted.has(id), mute: (id) => { toggleMute(id); refresh(); },
  avoid: (x, y) => { for (const c of cars.values()) if (Math.abs(c.x - x) < 3 && Math.abs(c.y - y) < 3 && inCar(c, x, y, 0.35)) return true; return false; },
  dancing: () => wedding.dancing, wedding,
  special: (id) => {
    const asker = ASKERS.findIndex((a) => a.id === id);
    if (asker >= 0) return [{ icon: wheelIcon('coin'), text: 'Дај пари', off: Math.hypot(ASKERS[asker].x - me.x, ASKERS[asker].y - me.y) > ASK_REACH ? 'Приближи се' : null, run: () => giveTo(asker) }];
    if (id === 'bartender') return [{ icon: wheelIcon('drink'), text: 'Нарачај', note: 'Пијалак, работа или друга музика', off: bar ? null : 'Дојди до шанкот', run: talkToBartender }];
    if (id === 'waiter') return [{ icon: wheelIcon('drink'), text: 'Нарачај', off: me.table === null || cafeOf(me.table) ? 'Прво седни на маса во Пролет' : null, run: () => { waiter.call(); toast(`${waiter.name} доаѓа`); } }];
    return [];
  },
});

/* ---------- high fives ---------- */

/** Raised hands: whose, for whom, since when. */
const asks = new Map<string, { to: string; at: number }>();
let claps: { a: string; b: string; at: number }[] = [];
const CLAP = 900;
const inFive = (p: Body) => p.id !== myId && !p.asleep && p.car == null && me.car === null && Math.hypot(p.body.x - me.x, p.body.y - me.y) <= FIVE_REACH;
/** Whoever holds a hand up for me and is close enough. */
function askedMe() { const now = performance.now(); for (const [id, f] of asks) { const p = others.get(id); if (f.to === myId && now - f.at < FIVE_WAIT && p && inFive(p) && !friends.ignores(id)) return p; } return null; }
function nearest() { let best: Body | null = null, d = Infinity; for (const p of others.values()) if (inFive(p)) { const e = Math.hypot(p.body.x - me.x, p.body.y - me.y); if (e < d) { best = p; d = e; } } return best; }
function highFive(p: Body | null = askedMe() ?? nearest()) {
  if (!p) return toast('Приближи се до некого за „Дај пет“');
  net.send({ t: 'move', x: me.x, y: me.y, d: me.dir, m: false });
  net.send({ t: 'five', to: p.id });
}
function fived(a: string, b: string, hit: boolean) {
  const now = performance.now(), p = others.get(a), q = others.get(b);
  if (!p || !q) return;
  if (!hit) {
    asks.set(a, { to: b, at: now });
    if (b === myId && friends.ignores(a)) return;
    if (b === myId) { toast(`${p.name} вели „Дај пет“! ${touch ? 'Допри го зеленото копче.' : 'Притисни E.'}`); sound.effect('jingle', fx.jingle, 0.15); }
    else if (a === myId) toast(`Чекаш „Дај пет“ од ${q.name}`);
    return;
  }
  asks.delete(a); asks.delete(b);
  claps.push({ a, b, at: now });
  const x = (p.body.x + q.body.x) / 2, y = (p.body.y + q.body.y) / 2, [loud, side] = from(x, y, 18);
  bursts.push({ kind: 'clap', x, y, h: 1.62, at: now + CLAP * 0.4 });
  sound.effect('clap', fx.clap, loud * 0.7, side, (CLAP * 0.4) / 1000);
}
/** How somebody stands while a hand is up: turned to the other one, and a step closer for the clap. */
function fiveOf(p: Body, now: number): { raise: number; angle?: number; dx: number; dy: number } | null {
  const blow = fight.of(p.id, now), foe = blow && others.get(blow.to);
  if (blow && foe) { const x = foe.body.x - p.body.x, y = foe.body.y - p.body.y, d = Math.hypot(x, y) || 1, step = 0.35 * Math.sin(Math.PI * blow.k); return { raise: Math.max(0.001, blow.k), angle: Math.atan2(x, y), dx: (x / d) * step, dy: (y / d) * step }; }
  claps = claps.filter((c) => now - c.at < CLAP);
  const c = claps.find((q) => q.a === p.id || q.b === p.id), f = asks.get(p.id);
  if (f && now - f.at >= FIVE_WAIT) asks.delete(p.id);
  const other = others.get(c ? (c.a === p.id ? c.b : c.a) : f && now - f.at < FIVE_WAIT ? f.to : '');
  if (!other) return null;
  const x = other.body.x - p.body.x, y = other.body.y - p.body.y, d = Math.hypot(x, y), sits = p.table !== null, still = !p.moving && !sits, k = c ? Math.max(0.001, (now - c.at) / CLAP) : 0;
  const step = c && !sits && d > 0.95 ? ((d - 0.95) / (other.table !== null ? 1 : 2)) * Math.sin(Math.PI * Math.min(1, k * 1.25)) : 0;
  return { raise: k, angle: still && d > 0.05 ? Math.atan2(x, y) : undefined, dx: d ? (x / d) * step : 0, dy: d ? (y / d) * step : 0 };
}

/* ---------- fists ---------- */

const fight = new Fight(strike);
function strike() {
  if (!playing || me.table !== null || me.car !== null || jailed || !fight.ready(performance.now())) return;
  net.send({ t: 'move', x: me.x, y: me.y, d: me.dir, m: false }); net.send({ t: 'punch' });
}
function struck(m: { id: string; to: string; n: number; strong: boolean; dx: number; dy: number }) {
  const p = others.get(m.id), q = others.get(m.to); if (!p || !q) return;
  fight.add(m.id, m.to, performance.now());
  const [loud, side] = m.id === myId || m.to === myId ? [1, 0] : from(q.body.x, q.body.y, 18);
  if (m.n === 0) { sound.effect('whoosh', fx.whoosh, loud * 0.3, side); if (m.id === myId) toast('Промаши!'); else if (m.to === myId) toast('Избегна удар!'); return; }
  q.hitAt = performance.now(); sound.effect(m.strong ? 'crash' : 'bump', m.strong ? fx.crash : fx.bump, loud * (m.strong ? 0.45 : 0.7), side);
  if (m.to === myId) { me.vx += m.dx; me.vy += m.dy; }
}

/* ---------- yelling at Serdzho ---------- */

/** Space, or the button on a phone. Drawn at once; the server tells the others. */
let crossing: { path: Vault; at: number; ms: number; x: number; y: number; v: number } | undefined;
/** When both feet came down, whether to go up again at once, and how many times faster than usual I can run right now. */
let landedAt = -Infinity, hopAsked = false, legsNow = 1, bumpedAt = 0;

function walkInput(v: ReturnType<typeof deep>) {
  let dx = stick?.dx ?? 0, dy = stick?.dy ?? (runOn ? -1 : 0);
  for (const k of held) if (MOVES[k] && !(v && TURNS[k])) { dx += MOVES[k][0]; dy += MOVES[k][1]; }
  return v ? v.steer(dx, dy) : [dx, dy];
}

/** The wall of the river: nobody jumps down there. */
function atRiver(x: number, y: number) { if (!solid) return false; const q = solid.barriers.slide(x, y, x, y); return q.x !== x || q.y !== y; }
function unsafeVault(x: number, y: number) {
  if (atRiver(x, y)) return true;
  for (const c of cars.values()) if (Math.abs(c.x - x) < 4 && Math.abs(c.y - y) < 4 && inCar(c, x, y, 0.32)) return true;
  return false;
}

function occupiedBench(id: number) {
  for (const p of others.values()) if (p.table === id) return true;
  return false;
}

function jump() {
  const p = others.get(myId), now = performance.now();
  if (!playing || !p || mountain.rides || mountain.away || me.table !== null || me.car !== null || p.body.busy || chairs.held(myId) !== undefined) return;
  if (crossing) { if (crossing.at + crossing.ms - now < HOP.early) hopAsked = true; return; }
  const up = p.leapt + (p.over ? lasts(p.over) : LEAP * LANDS) - now; if (up > 0) { if (up < HOP.early) hopAsked = true; return; } // a little early: it counts when the feet are down
  hopAsked = false; hop(me, RUN * legsNow, now - landedAt);
  const v = deep(); let [dx, dy] = walkInput(v); if (Math.hypot(dx, dy) < 0.05) [dx, dy] = v ? v.steer(0, -1) : [[0, 1], [-1, 0], [1, 0], [0, -1]][me.dir]; // standing still: over what one looks at
  if (getOver(p, dx, dy, now, 1.1 + Math.hypot(me.vx, me.vy) * 0.11)) return;
  crossing = undefined; p.leapt = now; p.over = undefined;
  net.send({ t: 'jump' });
}
/** Over the fence, bench or car in this direction, if there is one close enough and room behind it. */
function getOver(p: Body, dx: number, dy: number, now: number, reach: number) {
  const near = [...cars.values()].filter((c) => Math.abs(c.x - me.x) < 7 && Math.abs(c.y - me.y) < 7), path = !jailed && !p.leash && planVault(world, me, dx, dy, occupiedBench, atRiver, near, reach); if (!path) return false;
  net.send({ t: 'move', x: me.x, y: me.y, d: me.dir, m: true }); // so that the others see it from here
  crossing = { path, at: now, ms: lasts(path), x: me.x, y: me.y, v: Math.min(path.top > HAND_OVER ? 2.4 : RUN, Math.hypot(me.vx, me.vy)) }; p.leapt = now; p.over = path;
  p.body.angle = Math.atan2(path.dx, path.dy); net.send({ t: 'jump', over: packOver(path) });
  setTimeout(() => { if (crossing?.path === path) sound.effect('grab', fx.thump, 0.16, 0); }, crossing.ms * beatsOf(path)[0]); return true;
}
/** Where somebody is in a jump. Both feet come down together, and can be heard. */
function leapOf(p: Body, now: number) {
  const k = (now - p.leapt) / (p.over ? lasts(p.over) : LEAP), air = k > 0 ? jumpHeight(k, p.over) : 0;
  if (air > 0) p.up = true; else if (p.up) { p.up = false; footstep(p.id === myId, p.body, 1.7); }
  return k < 0 || k >= 1 ? null : { leap: k, air, over: p.over };
}

function yell() { if (dogNear) net.send({ t: 'yell' }); }

/* ---------- radio ---------- */

const stations = $('#stations');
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
whatsNew(() => { if (playing) { stopWalking(); closePanels(); } });
const volume = $<HTMLInputElement>('#volume');
function drawVolume() { volume.value = String(Math.round(radio.volume * 100)); $('#volume-val').textContent = `${volume.value}%`; radioRow.value = volume.value; $('#radio-too-val').textContent = `${volume.value}%`; }
volume.addEventListener('input', () => { radio.volume = Number(volume.value) / 100; drawVolume(); });
volume.addEventListener('change', save);
volume.addEventListener('pointerup', () => volume.blur()); // keys walk and choose stations again
drawVolume();
function drawStations() {
  $('#stations-now').textContent = !music ? `Радиото ти е исклучено. ${touch ? 'Вклучи го во телефонот.' : 'Притисни R за да го слушаш.'}` : radio.state === 'silent' ? `${STATIONS[tuned.s].name} не работи во моментов. Да пробаме друго?` : 'Што ќе слушаме?';
  stations.querySelectorAll('#stations-list .btn').forEach((b, i) => b.setAttribute('aria-pressed', String(i === tuned.s)));
}
function openStations() { stopWalking(); closePanels(); drawStations(); $('#stations-face').replaceChildren(face(BARTENDER)); stations.hidden = false; }
function choose(i: number) {
  if (stations.hidden || i >= STATIONS.length) return;
  stations.hidden = true;
  if (i === tuned.s) return toast(`${STATIONS[i].name} веќе свири`);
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
  toast(music ? `Радиото е вклучено: ${STATIONS[tuned.s].name}` : 'Радиото е исклучено, само за тебе');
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
/* The big map: a click on the small one, or M; M again closes it */
const atlasBox = $('#atlas'), atlas = new Atlas($<HTMLCanvasElement>('#atlas-map'), () => fromWeb('atlas.webp'), askTravel); atlas.town = council;
function openAtlas() {
  if (!playing || !atlasBox.hidden) return;
  $('#corner').classList.remove('open'); if (sheet) showSheet(false); board.close();
  atlasBox.hidden = false; atlas.show(...meOnMap());
}
function closeAtlas() { atlasBox.hidden = true; atlas.flag = null; $('#atlas-go').hidden = true; }

/* ---------- fast travel: hold a spot on the map ---------- */

/** Every square metre one can walk to from Prolet's door, found once. */
let walkable: Bits | null = null;
function reachable() {
  if (walkable) return walkable;
  // Ring after ring: only the outermost one is remembered, the whole town as a list is too much for a phone
  const seen = walkable = Bits.empty(W * H); let ring = [Math.floor(SPAWN.y) * W + Math.floor(SPAWN.x)], next: number[] = []; seen.set(ring[0]);
  for (; ring.length; ring = next, next = []) for (const c of ring) { const x = c % W, y = Math.floor(c / W); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + a, ny = y + b, k = ny * W + nx; if (nx < 1 || ny < 1 || nx >= W - 1 || ny >= H - 1 || seen.get(k) || blocked(world, nx + 0.5, ny + 0.5)) continue; seen.set(k); next.push(k); } }
  return seen;
}
/** The closest free ground to a spot on the map. */
function ground(x: number, y: number) {
  if (up(x)) { let to: { x: number; y: number } | null = null, near = 30; for (let j = -30; j <= 30; j++) for (let i = -30; i <= 30; i++) { const a = x + i, b = y + j, d = Math.hypot(i, j); if (d < near && !blocked(world, a, b) && ![...cars.values()].some((c) => inCar(c, a, b, 0.4))) { near = d; to = { x: a, y: b }; } } return to; }
  const ok = reachable(); let best: { x: number; y: number } | null = null, near = 40;
  for (let j = -40; j <= 40; j++) for (let i = -40; i <= 40; i++) { const a = Math.floor(x) + i, b = Math.floor(y) + j, d = Math.hypot(a + 0.5 - x, b + 0.5 - y); if (d >= near || a < 0 || b < 0 || a >= W || b >= H || !ok.get(b * W + a) || jammed(world, a + 0.5, b + 0.5) || [...cars.values()].some((c) => inCar(c, a + 0.5, b + 0.5, 0.4))) continue; near = d; best = { x: a + 0.5, y: b + 0.5 }; }
  return best;
}
let going: { x: number; y: number; name: string } | null = null;
/** What keeps me from travelling, or null. */
function stuck() {
  if (jailed || law.inside || (me.car === PATROL.id && me.carSeat !== 0 && [...others.values()].some((p) => p.siren))) return 'Не додека те држи полицијата';
  return work.job && work.job.k !== 'waiter' ? 'Прво заврши ја работата, или откажи ја' : null;
}
function askTravel(x: number, y: number, name: string) {
  const no = stuck(); if (no) return toast(no); if (up(x) !== up(me.x)) return toast(up(x) ? 'До Пониква се оди со автобус, такси или кола' : 'Прво врати се во Кочани, од паркингот');
  const to = ground(x, y);
  if (!to) return toast('Таму не може да се оди');
  going = { ...to, name }; atlas.flag = to; $('#atlas-go').hidden = false;
  $('#atlas-where').textContent = name ? `Да одиме: ${name}?` : 'Да одиме на ова место?'; $('#atlas-yes').focus({ preventScroll: true });
}
$('#atlas-no').addEventListener('click', () => { $('#atlas-go').hidden = true; atlas.flag = null; going = null; });
/** Set out: up from the chair or out of the car first, and the server is asked for both. */
let leaving: { x: number; y: number; name: string; until: number } | null = null;
$('#atlas-yes').addEventListener('click', () => {
  if (!going) return;
  setOut(going);
});
function setOut(to: { x: number; y: number; name: string }) {
  leaving = { ...to, until: performance.now() + 3000 }; going = null; closeAtlas(); stopWalking(); closePanels(); board.close();
  if (me.table !== null) stand(); else if (me.car !== null) net.send({ t: 'alight' }); else if (mountain.rides) net.send({ t: 'sled', do: 'pull' });
}
function fade() { const veil = $('#veil'); veil.classList.remove('go'); void veil.offsetWidth; veil.classList.add('go'); }
function travel(now: number) {
  if (!leaving) return;
  if (now > leaving.until) { leaving = null; return; }
  if (me.table !== null || me.car !== null) return;
  const { x, y, name } = leaving; leaving = null;
  Object.assign(me, { x, y, vx: 0, vy: 0, moving: false }); others.get(myId)?.body.place(x, y);
  net.send({ t: 'move', x, y, d: me.dir, m: false });
  fade();
  info(name ? `Стигна: ${name}` : 'Стигна');
}
$('#mini').addEventListener('click', () => { stopWalking(); openAtlas(); });
$('#atlas-close').addEventListener('click', closeAtlas);
$('#atlas-me').addEventListener('click', () => atlas.show(...meOnMap()));
$('#atlas-in').addEventListener('click', () => atlas.zoom(1.5)); $('#atlas-out').addEventListener('click', () => atlas.zoom(1 / 1.5));
$('#atlas-people').addEventListener('click', () => { closeAtlas(); board.show(); });

/* ---------- everybody in town, on Tab ---------- */

const ago = (ms: number) => { const m = Math.max(1, Math.round(ms / 60_000)), h = Math.round(m / 60), d = Math.round(h / 24); return m < 60 ? `пред ${m} мин` : h < 24 ? `пред ${h} ч` : `пред ${d} ${d === 1 ? 'ден' : 'дена'}`; };
function doing(p: Body) {
  if (p.asleep) return `Спие, не е тука · ${ago(Date.now() - p.asleep)}`;
  if (inHome(p.x, p.y)) return p.id === myId ? 'Дома' : 'Во некој стан';
  if (p.table !== null) return world.tables[p.table]?.name ?? 'На маса';
  const { x, y } = p.body, at = world.places.find((q) => x >= q.x0 && x < q.x1 && y >= q.y0 && y < q.y1)?.name, there = at ? ` · ${at}` : '';
  const what = p.job ? { waiter: 'Келнер', taxi: 'Таксист', police: 'Во патрола', dog: 'Го шета Серџо', clean: 'Го чисти паркот', deliver: 'Носи храна', race: 'Се трка', event: 'Помага на плоштадот', photo: 'Слика' }[p.job.k] : p.cook ? 'Готви' : p.trade ? DOES[p.trade] : p.car != null ? ((p.id === myId ? me.carSeat : p.carSeat) === 0 ? 'Вози' : 'Патник') : p.leash ? 'Го шета Серџо' : 'Пеш';
  return (p.call ? 'На телефон · ' : '') + what + there;
}
const board = new Board(
  () => [...others.values()].map((p) => { const mine = p.id === myId, level = mine ? work.shown : p.level ?? 1, mic = mine ? me.mic : p.mic; return { id: p.id, name: p.name, me: mine, verified: p.verified, asleep: p.asleep, level, founder: p.founder, shine: p.shine, title: titleOf(level), doing: doing(p), far: Math.hypot(p.body.x - me.x, p.body.y - me.y), mic: !mic ? 'off' as const : (mine ? me.whisper : p.whisper) ? 'whisper' as const : 'on' as const, talking: p.talking, muted: muted.has(p.id), call: mobile.call?.id === p.id ? 'me' as const : p.call && !mine ? 'other' as const : null }; }),
  (id) => { const p = others.get(id)!; return face({ look: lookFor(p.name, p.look), wear: p.wear }); },
  toggleMute,
  (id) => travelTo(id),
  (id) => mobile.dial(id),
  (id) => { board.close(); safety.report(id); },
);
function travelTo(id: string) {
  const p = others.get(id); if (!p) return;
  const no = stuck(); if (no) return toast(no); if (up(p.body.x) !== up(me.x)) return toast(up(me.x) ? `${p.name} е во Кочани. Врати се од паркингот.` : `${p.name} е на Пониква. Оди со автобус од станицата, со такси или со кола!`);
  const to = ground(p.body.x, p.body.y); if (!to) return toast(`Сега не може да се стигне до ${p.name}`);
  setOut({ ...to, name: `кај ${p.name}` });
}

/* ---------- the phone, on P ---------- */

/** How the microphone was before the call; it goes back to that. */
let micWas = false, wantWas = false;
/** Whoever is on the phone is heard, also when their microphone was off; one that is opening just now is waited for. */
async function callMic(id: string) {
  while (micBusy && me.call === id) await new Promise((ok) => setTimeout(ok, 50));
  if (me.call !== id || me.mic) return;
  await toggleMic(); if (!me.call) afterCall(); // they hung up while it was opening
}
function afterCall() { if (micWas || !me.mic) return; setMic(false); wantMic = wantWas; }
const away = (run: () => void) => () => { mobile.close(); run(); };
$('#s-phone').append(glyph('phone'));
const mobile: Phone = new Phone({
  parent: $('#hud'), button: $('#s-phone'), touch,
  apps: [
    { name: 'Телефон', icon: 'phone', look: ['#4fdc72', '#1fa347'], run: () => mobile.show('calls') },
    { name: 'Настани', icon: 'dates', look: ['#ff7a9a', '#a3265a'], run: away(() => agenda.open()), on: () => pub.on || agenda.on, news: () => agenda.news },
    { name: 'Луѓе', icon: 'people', look: ['#5cb2ff', '#1f6fe0'], run: away(() => board.show()) },
    { name: 'Мапа', icon: 'map', look: ['#ffb14a', '#e8622c'], run: away(() => { stopWalking(); openAtlas(); }) },
    { name: 'Кариера', icon: 'work', look: ['#ffd45c', '#d99a12'], run: away(() => career.open()) },
    { name: 'Сметки', icon: 'bill', look: ['#7fd6a0', '#2f8f5b'], run: away(() => law.bills()) },
    { name: 'Мои места', icon: 'shop', look: ['#ff8a6a', '#c2402f'], run: away(() => firms.open()) },
    { name: 'Општина', icon: 'hall', look: ['#8fa8ff', '#3b52b8'], run: away(() => council.open()), on: () => council.calls },
    { name: 'Нарачај', icon: 'food', look: ['#ffb36b', '#d9541e'], run: away(() => meals.open()) },
    { name: 'Дома', icon: 'home', look: ['#ffc46b', '#b5634a'], run: away(() => homes.open()) },
    ...(APP ? [] : [{ name: 'Радио', icon: 'radio', look: ['#ff5f8f', '#c9307a'], run: () => mobile.show('radio'), on: () => music } satisfies PhoneApp]),
    { name: 'Торба', icon: 'bag', look: ['#c98f62', '#8a5630'], run: away(toggleBag) },
    { name: 'Глас', icon: 'mic', look: ['#b58cff', '#6b3fd1'], run: away(toggleVoice), on: () => me.mic },
    { name: 'Такси', icon: 'taxi', look: ['#ffe14d', '#e0a800'], run: away(() => { if (me.car !== null) return toast('Веќе седиш во кола'); stopWalking(); closePanels(); callTaxi(); }) },
    { name: 'Задачи', icon: 'tasks', look: ['#ff9d5c', '#d9541e'], run: away(openTasks) },
    { name: 'Гаража', icon: 'car', look: ['#7fb4ff', '#2f5fc4'], run: away(openGarage) },
    { name: 'Покани', icon: 'invite', look: ['#4fd8d0', '#16918f'], run: () => void invite() },
    { name: 'Поглед', icon: 'eye', look: ['#8fa3c8', '#4b5d86'], run: toggleView, on: () => wantSolid },
    { name: 'Безбедност', icon: 'shield', look: ['#59c98a', '#1f7d55'], run: away(() => safety.home()) },
    { name: 'Поставки', icon: 'settings', look: ['#a5a9b5', '#5b5f6b'], run: () => mobile.show('settings') },
    { name: touch ? 'Помош' : 'Копчиња', icon: 'help', look: ['#7d86ff', '#3d43c4'], run: () => mobile.show('help') },
  ],
  help: touch ? [
    ['Палка', 'Одење и возење. Најгоре е трчање'], ['Екран', 'Влечи за да гледаш наоколу, со два прста зумираш'], ['Зелено', 'Што можеш да направиш тука'], ['Човек', 'Допри некого за да направите нешто заедно'], ['Мапа', 'Допри ја, па задржи на место за да отидеш таму'], ['Микрофон', 'Вклучи, исклучи. Кој те слуша избираш во „Глас“'],
  ] : [
    ['W A S D', 'Одење или возење'], ['Глувче', 'Влечи за да гледаш наоколу, тркалцето зумира'], ['Shift', 'Трчање, или побрзо возење'], ['Space', 'Скок, или рачна кочница'], ['E', 'Користи што е блиску, седни, разговарај'], ['O', 'Земи или врати стол'], ['P', 'Телефон, и јавување на повик'], ['Z', 'Одбиј повик или прашање'], ['K', 'Зборувај: вклучи или исклучи микрофон'], ['N', 'Шепоти, на маса или во кола'], ['Enter', 'Пораки'], ['Tab', 'Сите во градот'], ['M', 'Мапа'], ['Q', 'Торба'], ['J', 'Пари и работа'], ['G', 'Направи нешто со некого'], ['H', 'Дај пет'], ['X', 'Удри'], ['L', 'Лаптоп, на маса'], ...(APP ? [] : [['R', 'Радио; во кола: следна станица'] as [string, string]]), ['V', 'Поглед: твоите очи, зад рамото или одозгора'], ['I', 'Копирај линк за покана'],
  ],
  sliders: [
    ...(APP ? [] : [{ name: 'Јачина на радиото', read: () => radio.volume, set: (v: number) => { radio.volume = v; drawVolume(); }, done: save }]),
    { name: 'Гласови', read: () => sound.people / 2, set: (v) => { sound.people = v * 2; drawPeople(); }, done: save },
    { name: 'Звуци од градот', read: () => ambient.volume, set: (v) => { ambient.volume = v; drawAround(); }, done: save },
  ],
  profile: () => (mySession() ? { name: me.name, verified: true } : account.ready ? { name: me.name, verified: false } : null), openProfile: () => { mobile.close(); account.show(); },
  contacts: () => [...others.values()].filter((p) => p.id !== myId).map((p) => ({ id: p.id, name: p.name, verified: p.verified, doing: doing(p), busy: !!p.call, away: !!p.asleep })).sort((a, b) => Number(a.away) - Number(b.away) || a.name.localeCompare(b.name) || (a.id < b.id ? -1 : 1)),
  face: (id) => { const p = others.get(id); return p ? face({ look: lookFor(p.name, p.look), wear: p.wear }) : null; },
  send: (what, to) => { sound.unlock(); net.send(what === 'call' ? { t: 'phone', do: what, to: to! } : { t: 'phone', do: what }); },
  talks: (id) => {
    me.call = id;
    if (id) { if (muted.has(id)) toggleMute(id); micWas = me.mic || (micBusy && !holdTalk); wantWas = wantMic; void callMic(id); }
    else afterCall();
    refresh();
  },
  tape: {
    greet: (done) => sound.clip(greeting, 0, 0.5, done), play: (pcm, done) => sound.clip(pcm, LINE, 0.9, done), send: (m) => net.send(m),
    listen: async (on) => {
      micWas = me.mic || (micBusy && !holdTalk); wantWas = wantMic; while (micBusy) await new Promise((ok) => setTimeout(ok, 50));
      if (!me.mic) await toggleMic(); if (!me.mic) { wantMic = wantWas; return false; } sound.tape = on; return true;
    },
    quit: () => { sound.tape = null; afterCall(); },
  },
  mic: () => me.mic, toggleMic: () => void toggleMic(), quiet: (id) => muted.has(id) || friends.ignores(id), refuse: (id) => friends.ignores(id),
  talk: { hold: () => holdTalk, toggle: () => setHold(!holdTalk) },
  radio: APP ? null : { on: () => (me.car !== null ? carTunes.has(me.car) : music), station: () => STATIONS[me.car !== null ? carTunes.get(me.car) ?? 0 : tuned.s].name, toggle: () => { if (me.car !== null) carDial(); else toggleMusic(); } }, view: { solid: () => wantSolid, says: () => SEEN[seen()], toggle: toggleView, wish: () => wish, choose: (w) => { wish = w; found = null; solid?.wish(w); save(); } },
  sound: (name, make, loud) => sound.effect(name, make, loud, 0, 0, false), info: (text) => info(text),
  changed: () => { if (mobile?.open) { if (touch) stopWalking(); if (sheet) showSheet(false); } },
});
function togglePhone() { if (!mobile.open) { closePanels(); closeAtlas(); board.close(); if (!chatForm.hidden) closeChat(); } mobile.key(); }
function pins(): Pin[] {
  const list: Pin[] = [{ name: waiter.name, x: waiter.x, y: waiter.y, kind: 'staff' }, { name: waiter.bartender.name, x: waiter.bartender.x, y: waiter.bartender.y, kind: 'staff' }, { name: 'Серџо', x: dog.x, y: dog.y, kind: 'dog' }];
  for (const r of regulars.list) list.push({ name: r.name, x: r.body.x, y: r.body.y, kind: 'regular' });
  for (const p of awake()) if (p.id !== myId) { const at = onMap(p.body); if (!at) continue; const [x, y] = at; list.push({ name: p.name, x, y, kind: 'player', talking: p.talking }); }
  for (const g of work.guests.values()) if (g.table === null) list.push({ name: g.name, x: g.x, y: g.y, kind: 'regular' });
  { const s = crews.walker(); if (s) list.push({ name: 'Курирот од маалото', x: s.x, y: s.y, kind: 'regular' }); }
  if (street.meets) list.push({ ...street.meets, kind: 'dog' });
  // The first ones get the best places for their names
  if (work.job && work.job.r) list.push({ name: 'Твојата работа', x: work.job.x, y: work.job.y, kind: 'dog' });
  return [{ name: `${me.name} (ти)`, x: meOnMap()[0], y: meOnMap()[1], kind: 'me' as const, talking: others.get(myId)?.talking }, ...list.reverse()];
}
// Whatever is open at the bottom pushes the microphone and the chat up
const sheets = ['#table-panel', '#menu', '#stations', '#voice', '#ask', '#bag'].map((s) => $(s));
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
  else if (phone.matches && !toldCup) { toldCup = true; toast('Допри ја шолјата за твојата маса'); }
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
      m.type = 'button'; m.className = 'btn mute'; m.textContent = on ? 'Врати звук' : 'Исклучи звук';
      m.setAttribute('aria-pressed', String(on)); m.setAttribute('aria-label', `${on ? 'Врати звук' : 'Исклучи звук'} ${name}`);
      m.addEventListener('click', () => { m.blur(); toggleMute(id); });
      li.append(m);
    }
    ul.append(li);
  };
  row('me', `${me.name} (ти)`, me.mic ? (me.whisper ? 'шепоти' : 'микрофон вклучен') : 'микрофон исклучен');
  for (const p of mates()) {
    row(p.id, p.name, muted.has(p.id) ? 'без звук кај тебе' : `${p.mic ? (p.whisper ? 'шепоти' : 'микрофон вклучен') : 'микрофон исклучен'}${voice.state(p.id) === 'connected' ? '' : ' · преку сервер'}`);
  }
  $('#t-mic').textContent = me.mic ? 'Исклучи микрофон' : 'Вклучи микрофон';
  $('#t-mic').classList.toggle('live', me.mic);
  $('#t-whisper').textContent = me.whisper ? 'Престани да шепотиш' : onBench() ? 'Шепоти на клупата' : 'Шепоти на масата'; $('#t-leave').textContent = onBench() ? 'Стани' : 'Стани од маса'; $('#t-whisper').setAttribute('aria-pressed', String(me.whisper));
  for (const b of ['#t-order', '#t-laptop']) $(b).hidden = onBench(); if (homes.inside) $('#t-order').hidden = true;
  $('#t-order').textContent = cafeOf(me.table) ? 'Нарачај пак' : `Викни ${waiter.name}`;
  $('#t-round').hidden = onBench() || !mates().length;
  $('#t-laptop').textContent = me.laptop ? 'Затвори лаптоп' : 'Извади лаптоп';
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
  chatForm.hidden = false; chatText.placeholder = !me.whisper ? 'Напиши им на сите' : me.table !== null ? 'Само за твојата маса' : 'Само за колата';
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
  if (text) net.send({ t: 'chat', scope: me.whisper ? 'table' : 'all', text });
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


let braking: boolean | null = null;
function drawHotbar() { whenArt(hotbar); }
function hotbar() {
  icon('#s-mic', micIcon(me.mic)); drawMicState();
  icon('#talk', micIcon(me.mic));
  $('#talk').classList.toggle('on', me.mic); for (const s of ['#talk', '#s-mic']) $(s).classList.toggle('whisper', me.whisper);
  icon('#s-table', me.table === null ? tableIcon() : cup());
  $('#s-table').hidden = me.table === null && (touch || !use); // on a phone the big button does it
  icon('#s-chat', chatIcon);
  icon('#s-yell', yellIcon()); icon('#s-siren', horned ? hornIcon() : sirenIcon());
  icon('#s-five', handIcon()); icon('#s-chair', wheelIcon('chair')); $('#s-chair').classList.toggle('on', chairs.held(myId) !== undefined);
  icon('#s-laptop', thing(me.laptop ? 'laptop3' : 'lapshut3'));
  $('#s-laptop').hidden = me.table === null;
  $('#s-laptop').classList.toggle('on', me.laptop);
  $('#s-laptop').setAttribute('aria-pressed', String(me.laptop));
  icon('#s-bank', bankIcon());
  $('#s-bank').hidden = bankUse === null;
  $('#s-bank').classList.toggle('on', me.bank);
  $('#s-bank').classList.toggle('idle', bankUse === 'busy');
  $('#s-bank').setAttribute('aria-pressed', String(me.bank));
  $('#s-mic').classList.toggle('on', me.mic);
  $('#s-table').classList.toggle('on', !!use);
  $('#s-chat').classList.toggle('on', !chatForm.hidden);
}

/* ---------- E: use whatever is closest ---------- */

/** What E does here, and where its hint floats; on touch screens a button says `tap`, or the label. Add new things to this list. */
interface Use { label: string; /** null: no button for it now */ tap?: string | null; x: number; y: number; hint: boolean; run: () => void }
let use: Use | null = null;
function usable(): Use | null {
  if (crossing) return null;
  if (mountain.away) return null; if (mountain.rides) return mountain.use();
  const task = shifts.use(); if (task) return task;
  const wants = friends.question(); if (wants) return { ...wants, tap: null, hint: false };
  const feast = wedding.use(); if (feast) return feast;
  if (me.car !== null) {
    const race = me.carSeat === 0 ? street.use() : null; if (race) return race;
    const c = cars.get(me.car);
    const fast = Math.abs(c?.v ?? 0) > STEP_OUT;
    return { label: onMoped() ? (fast ? 'Скокни' : 'Слези') : fast ? 'Скокни надвор' : 'Излези', x: me.x, y: me.y - 1.6, hint: !!c && !fast && !street.racing, ...(street.racing && { tap: null }), run: () => net.send({ t: 'alight' }) };
  }
  if (jailed) return { label: `Зад решетки: ${Math.max(0, Math.ceil((jailed - performance.now()) / 1000))} с`, x: me.x, y: me.y - 1.2, hint: true, run: () => toast('Вратата е заклучена. Почекај да ти истече времето.') };
  if (friends.football.on) return null;
  if (rod) return { label: rod === 'bite' ? 'Влечи!' : 'Чекај да гризне…', tap: rod === 'bite' ? 'Влечи!' : 'Чекај…', x: me.x, y: me.y - 1.4, hint: true, run: fish };
  const five = askedMe();
  if (five) return { label: `Дај пет: ${five.name}`, x: five.body.x, y: five.body.y - 0.5, hint: true, run: () => highFive(five) };
  if (me.table !== null) return { label: onBench() ? 'Стани' : 'Стани од маса', tap: null, x: me.x, y: me.y, hint: false, run: stand };
  if (work.job?.act && Math.hypot(work.job.x - me.x, work.job.y - me.y) <= work.job.r) { const j = work.job; return { label: serving ? 'Само момент…' : j.act!, tap: serving ? null : undefined, x: j.x, y: j.y - 0.6, hint: true, run: doJob }; }
  const stove = kitchen.use() ?? trade.use() ?? ajvar.use() ?? pub.use(); if (stove) return stove; const lens = shoot.use(); if (lens) return lens;
  const carried = chairs.held(myId); if (carried !== undefined) return putting(carried);
  const rite = friends.koleda.use() ?? mountain.use(); if (rite) return rite;
  // Somebody right in front of me counts more than a thing, unless the thing is closer; without a thing, anybody close will do
  const home = homes.use(); if (home?.door) return home; // also with a crowd at the door
  const thing = home ?? usableThing(), who = friends.before(!thing);
  if (who && (!thing || Math.hypot(who.x - me.x, who.y - me.y) < Math.hypot(thing.x - me.x, thing.y - me.y))) return { label: `Направи нешто со ${who.name}`, tap: who.name, x: who.x, y: who.y - 0.5, hint: !friends.wheel.open, run: () => friends.open(who.id) };
  const shed = goods.use(); if (shed) return shed;
  const firm = firms.use(); if (firm && (!thing || Math.hypot(firm.x - me.x, firm.y - me.y) < Math.hypot(thing.x - me.x, thing.y - me.y))) return firm;
  return online.use() ?? thing ?? career.use() ?? law.use(me) ?? street.use() ?? ajvar.begins();
}
/** A chair in the hands: to the closest table with room for it, or back where it was. */
function putting(id: number): Use {
  const off = (t: Table) => Math.hypot(Math.max(t.x - me.x, 0, me.x - t.x - t.w), Math.max(t.y - me.y, 0, me.y - t.y - t.h));
  const close = world.tables.filter((t) => off(t) < SET && chairs.fits(id, t.id)).sort((a, b) => off(a) - off(b)), t = close.find((q) => chairs.room(id, q.id, me));
  if (t) return { label: 'Стави го столот тука', x: t.x + t.w / 2, y: t.y, hint: true, run: () => net.send({ t: 'chair', put: t.id }) };
  return { label: close.length ? 'Нема место за стол. Врати го' : 'Врати го столот', tap: 'Врати го столот', x: me.x, y: me.y - 1.4, hint: true, run: () => net.send({ t: 'chair' }) };
}
/** The closest chair I could take right now. */
function freeChair() {
  const p = others.get(myId); if (!p || me.table !== null || me.car !== null || jailed || law.inside || crossing || p.job || p.leash || p.drink !== null) return;
  let best: number | undefined, d = GRAB; const sat = new Set([...others.values(), ...work.guests.values(), ...regulars.list].filter((q) => q.table !== null).map((q) => `${q.table}:${q.seat}`));
  for (const h of chairs.homes) {
    const m = chairs.moved.get(h.id); if (m && 'by' in m) continue; const table = m ? m.table : h.table, seat = m ? AWAY + h.id : h.seat, s = chairs.seat(table, seat); if (!s) continue;
    const e = Math.hypot(s.x - me.x, s.y - me.y); if (e < d && !sat.has(`${table}:${seat}`)) { best = h.id; d = e; }
  }
  return best;
}
let toldChair = false, chairsAt = 0;
/** O: takes the closest free chair, or lets go of the one in my hands. */
function chairKey() {
  if (!playing) return; if (chairs.held(myId) !== undefined) return net.send({ t: 'chair' });
  const id = freeChair(); if (id !== undefined) return net.send({ t: 'chair', take: id });
  const p = others.get(myId); toast(me.table !== null ? 'Прво стани' : p && (p.job || p.leash || p.drink !== null) ? 'Рацете ти се полни' : 'Тука нема слободен стол');
}
/** Where every chair is that is not in its place. */
function strayChairs() {
  const out: { id: number; x: number; y: number; a: number; up?: number; tall: boolean }[] = [];
  for (const [id, m] of chairs.moved) { const tall = !!world.tables[chairs.homes[id]?.table]?.tall; if (!('by' in m)) out.push({ id, x: m.x, y: m.y, a: m.a, tall }); else { const b = others.get(m.by)?.body; if (b) out.push({ id, x: b.x, y: b.y, a: b.angle, up: tall ? 0.2 : 0.3, tall }); } }
  return out;
}
/** The same for things: tables, the bar, stalls, cars, Serdzho. */
function usableThing(): Use | null {
  const holding = !!others.get(myId)?.leash, far = Math.hypot(dog.x - me.x, dog.y - me.y);
  const canLeash = !holding && !dog.sad && far < 2.2 && ![...others.values()].some((p) => p.leash);
  const serdzho: Use = { label: 'Земи го Серџо на поводник', tap: 'Прошетај го Серџо', x: dog.x, y: dog.y - 1.2, hint: true, run: () => net.send({ t: 'leash', on: true }) };
  // He is always around the tables, so there the closer of the two counts
  if (canLeash && near !== null) { const t = world.tables[near]; if (far < Math.hypot(t.x + t.w / 2 - me.x, t.y + t.h / 2 - me.y)) return serdzho; }
  // The bins of the park stand beside benches: there too the closer one counts
  const bin = work.job || !work.purse || holding ? undefined : bins.find((b) => Math.hypot(b.x - me.x, b.y - me.y) < TIDY.reach), seat = near === null ? null : world.tables[near];
  if (bin && (!seat || Math.hypot(bin.x - me.x, bin.y - me.y) < Math.hypot(seat.x + seat.w / 2 - me.x, seat.y + seat.h / 2 - me.y))) return { label: `Исчисти го паркот: ${payOf('clean')} ден`, tap: 'Исчисти го паркот', x: bin.x, y: bin.y - 1.2, hint: true, run: () => { asked(); net.send({ t: 'work', k: 'clean' }); } };
  // Green Hub is on the second floor: the door in the street leads straight up, the one upstairs back down
  for (const [from, to, label, name] of [[DOOR, HALL, 'Качи се во Green Hub', 'Green Hub, втор кат'], [HALL, DOOR, 'Излези на улица', 'пред Green Hub']] as const) if (!holding && Math.hypot(from[0] + OX - me.x, from[1] + OY - me.y) < 1 && inHub(me.x, me.y) === (from === HALL)) return { label, x: from[0] + OX, y: from[1] + OY - 0.8, hint: true, run: () => setOut({ x: to[0] + OX, y: to[1] + OY, name }) };
  const wc = toiletAt(me.x - OX, me.y - OY);
  if (wc && !holding) return { label: relief ? 'Само момент…' : 'Оди во тоалет', tap: relief ? null : 'Тоалет', x: wc[1][0] + OX, y: wc[1][1] + OY - 0.6, hint: true, run: relieve };
  const river = !holding && FISHING.find(({ at }) => Math.hypot(at[0] + OX - me.x, at[1] + OY - me.y) < FISH_REACH);
  if (river) return { label: 'Фрли јадица', tap: 'Лови риба', x: river.at[0] + OX, y: river.at[1] + OY - 1, hint: true, run: fish };
  if (near !== null) { const t = world.tables[near]; return { label: 'Седни', x: t.x + t.w / 2, y: t.y, hint: true, run: () => sit(t.id) }; }
  if (bar) return { label: 'Разговарај со шанкерот', x: waiter.bartender.x, y: waiter.bartender.y - 0.4, hint: true, run: talkToBartender };
  const asks_ = ASKERS.findIndex((a) => Math.hypot(a.x - me.x, a.y - me.y) < ASK_REACH);
  if (asks_ >= 0) return { label: 'Дај нешто', x: ASKERS[asks_].x, y: ASKERS[asks_].y - 1.2, hint: !ask.open, run: () => giveTo(asks_) };
  const stall = stallAt(me.x, me.y);
  if (stall) return { label: `Купи: ${STALLS[stall.v].name}`, x: stall.x + 0.5, y: stall.y - 0.4, hint: true, run: () => shop(stall.v) };
  if (atStation(me.x, me.y)) return { label: 'Земи кафе за носење', tap: 'Кафе за носење', x: STATION.x, y: STATION.y - 0.6, hint: true, run: openKiosk };
  const desk = spotAt(me.x, me.y);
  if (desk) return police(desk);
  if (canLeash) return serdzho;
  const lot = holding ? -1 : forSaleAt(me.x, me.y);
  if (lot >= 0) { const c = SHOWN[lot]; return { label: `Купи: ${nameOf(c.color)} · ${costOf(c.color)} ден`, tap: `Купи: ${nameOf(c.color)}`, x: c.x, y: c.y - 1.4, hint: !ask.open, run: () => buyCar(lot) }; }
  const c = nearCar();
  if (c) {
    const free = !riders(c.id).some((p) => p.carSeat === 0);
    if (isMoped(c.color)) { const at = { x: c.x, y: c.y - 1, hint: true, run: () => net.send({ t: 'board', c: c.id }) }; return free ? (ownedBy.get(c.id) === myId ? { label: 'Вози го твојот мопед', tap: 'Твојот мопед', ...at } : { label: c.color === WORK_MOPED && work.job?.k !== 'deliver' ? 'Мопед за курири' : 'Качи се на мопедот', ...at }) : { label: 'Качи се одзади', ...at }; }
    if (ownedBy.get(c.id) === myId && free) return { label: `Вози ја твојата ${nameOf(c.color)}`, tap: 'Твојата кола', x: c.x, y: c.y - 1.4, hint: true, run: () => net.send({ t: 'board', c: c.id }) };
    return { label: isTraffic(c.id) && free ? `Преземи: ${nameOf(c.color)}` : c.color === TAXI ? (free ? 'Вози го таксито' : 'Влези во таксито') : `${free ? 'Вози' : 'Влези'}: ${nameOf(c.color)} · ${engineOf(c.color).class}`, x: c.x, y: c.y - 1.4, hint: true, run: () => net.send({ t: 'board', c: c.id }) };
  }
  if (holding) return { label: 'Пушти го Серџо', x: me.x, y: me.y, hint: false, run: () => net.send({ t: 'leash', on: false }) };
  return null;
}
function nearCar() {
  let best: CarView | null = null, d = REACH;
  // One in traffic stops a little before whoever stands in its way, and is taken from there
  for (const c of cars.values()) { const e = Math.hypot(c.x - me.x, c.y - me.y), drives = isTraffic(c.id) && !riders(c.id).length; if (c.id === CHASER || (drives && Math.abs(c.v) > 4)) continue; if (e < (drives ? d + 1.8 : d) && inCar(c, me.x, me.y, drives ? 3 : 1.3)) { best = c; d = Math.min(d, e); } }
  return best;
}
function tableAction() {
  const u = usable();
  if (u) u.run(); else toast('Тука нема што да се користи. Приближи се до маса, шанк, тезга или кола.');
}
async function invite() {
  if (touch && navigator.share) { try { return await navigator.share({ title: document.title, url: SITE }); } catch (e) { if ((e as DOMException).name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(SITE); toast('Линкот за покана е копиран'); } catch { toast(SITE); }
}
const actions: [string, string, () => void][] = [
  ['#s-mic', 'Микрофон', () => void toggleMic()], ['#s-table', 'Користи', () => { if (phone.matches && me.table !== null) showSheet(!sheet); else tableAction(); }],
  ['#s-chat', 'Пораки', () => (chatForm.hidden ? openChat() : closeChat())], ['#s-phone', 'Телефон', togglePhone],
  ['#s-laptop', 'Лаптоп', toggleLaptop], ['#s-bank', 'Пауербанк', toggleBank], ['#s-yell', 'Викни му на Серџо', yell], ['#s-siren', 'Сирена или свирка', toggleSiren], ['#s-five', 'Дај пет', () => highFive()], ['#s-chair', 'Стол', chairKey],
];
for (const [sel, name, run] of actions) {
  const b = $(sel);
  b.addEventListener('click', () => { b.blur(); run(); });
  b.addEventListener('pointerenter', () => { $('#slot-name').textContent = sel === '#s-table' ? use?.label ?? 'Користи' : sel === '#s-laptop' ? (me.laptop ? 'Тргни го лаптопот' : 'Стави го лаптопот на маса') : sel === '#s-bank' ? bankLabel() : sel === '#s-chair' ? (chairs.held(myId) === undefined ? 'Земи го столот' : 'Врати го столот') : name; });
  b.addEventListener('pointerleave', () => { $('#slot-name').textContent = ''; });
}
$('#t-mic').addEventListener('click', () => { $('#t-mic').blur(); void toggleMic(); });
$('#talk').addEventListener('pointerdown', (e) => { if (holdTalk) { e.preventDefault(); void talkDown(); } });
for (const ev of ['pointerup', 'pointercancel', 'pointerleave'] as const) $('#talk').addEventListener(ev, talkUp);
$('#talk').addEventListener('click', () => { $('#talk').blur(); if (!holdTalk || me.call) void toggleMic(); });
$('#t-leave').addEventListener('click', stand);

function face(o: Outfit) {
  const cv = Object.assign(document.createElement('canvas'), { width: 24, height: 24 });
  whenArt(() => { const c = cv.getContext('2d')!; c.clearRect(0, 0, 24, 24); c.drawImage(portrait(o), 0, 0); });
  return cv;
}

/* minimap: a shrunken copy of the painted ground */
const MINI = 2;
const mini = $<HTMLCanvasElement>('#mini'), mc = mini.getContext('2d')!;
const lawn = sprite(8, 8, (r) => r(0, 0, 8, 8, '#5f8c3e')), small = () => pic('map') ?? lawn;
/** The rooms of homes are on no map: whoever is in mine is shown at its front door, others at home not at all. */
function onMap(p: { x: number; y: number }): [number, number] | null { const i = homeAt(p.x, p.y, 1); if (i < 0) return [p.x, p.y]; if (i !== homes.room?.slot) return null; const s = doorSpot(homes.room.place); return [s.x, s.y]; }
const meOnMap = (): [number, number] => onMap(me) ?? [me.x, me.y];
function drawMini() {
  const w = mini.width, h = mini.height, [mx, my] = meOnMap();
  if (up(me.x)) {
    const x = Math.max(AREA.x, Math.min(AREA.x + AREA.w - w / MINI, mx - w / MINI / 2)), y = Math.max(AREA.y, Math.min(AREA.y + AREA.h - h / MINI, my - h / MINI / 2)), m = map2d(), k = m.width / AREA.w; mc.imageSmoothingEnabled = true; mc.drawImage(m, (x - AREA.x) * k, (y - AREA.y) * k, (w / MINI) * k, (h / MINI) * k, 0, 0, w, h);
    const dot = (px: number, py: number, color: string) => { const a = Math.round((px - x) * MINI), b = Math.round((py - y) * MINI); mc.fillStyle = '#12101f'; mc.fillRect(a - 3, b - 3, 6, 6); mc.fillStyle = color; mc.fillRect(a - 2, b - 2, 4, 4); };
    for (const p of awake()) if (p.id !== myId && up(p.x)) dot(p.x, p.y, '#6fc3ff'); return dot(me.x, me.y, '#ffe57a');
  }
  const x = Math.round(Math.max(0, Math.min(W * MINI - w, me.x * MINI - w / 2))), y = Math.round(Math.max(0, Math.min(H * MINI - h, me.y * MINI - h / 2)));
  mc.imageSmoothingEnabled = false;
  mc.fillStyle = '#619244'; mc.fillRect(0, 0, w, h); for (const [name, P] of MAPS) if (x + w > P.x * MINI && x < (P.x + P.w) * MINI && y + h > P.y * MINI && y < (P.y + P.h) * MINI) { const im = pic(name); if (im) mc.drawImage(im, P.x * MINI - x, P.y * MINI - y, P.w * MINI, P.h * MINI); }
  if (x < (TOWN.x + TOWN.w) * MINI && x + w > TOWN.x * MINI && y < (TOWN.y + TOWN.h) * MINI && y + h > TOWN.y * MINI) mc.drawImage(small(), TOWN.x * MINI - x, TOWN.y * MINI - y, TOWN.w * MINI, TOWN.h * MINI);
  mc.drawImage(cup(), Math.round((OX + 9) * MINI - x - 6), Math.round((OY + 5) * MINI - y - 6));
  const dot = (px: number, py: number, color: string) => { const a = Math.round(px * MINI - x), b = Math.round(py * MINI - y); mc.fillStyle = '#12101f'; mc.fillRect(a - 3, b - 3, 6, 6); mc.fillStyle = color; mc.fillRect(a - 2, b - 2, 4, 4); };
  for (const c of cars.values()) if (isMoped(c.color) && !astride.has(c.id) && (ownedBy.get(c.id) === myId || (c.color === WORK_MOPED && work.job?.k === 'deliver'))) dot(c.x, c.y, c.color === WORK_MOPED ? '#ff8a3c' : '#8dff9a');
  for (const p of awake()) if (p.id !== myId && onMap(p)) dot(...onMap(p)!, '#ffffff');
  for (const r of regulars.list) dot(r.body.x, r.body.y, '#9fe3ff');
  if (work.job?.r) { const e = 5, a = Math.max(e, Math.min(w - e, work.job.x * MINI - x)), b = Math.max(e, Math.min(h - e, work.job.y * MINI - y)); mc.fillStyle = '#12101f'; mc.fillRect(a - 5, b - 5, 10, 10); mc.fillStyle = Math.floor(performance.now() / 400) % 2 ? '#ff9d3c' : '#ffe57a'; mc.fillRect(a - 3, b - 3, 6, 6); }
  dot(mx, my, '#ffe57a');
}

/* ---------- input ---------- */

const held = new Set<string>();
const MOVES: Record<string, [number, number]> = {
  KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
};
/** In the view from behind, these two look around. */
const TURNS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 };
let stick: { id: number; at: number; x: number; y: number; dx: number; dy: number; /** let go now, and the legs keep running */ lock?: boolean } | null = null;

/** A mouse or finger that looks around, until it turns out to be a click. */
let gaze: { id: number; x: number; y: number; far: number; at: number } | null = null, lookedAt = -1e9;
/** Phones: running on by itself, after the stick was pulled far up and let go. */
let runOn = false;
/** Phones: which thumb walks. The other one looks around. */
let swapped = false; try { swapped = localStorage.getItem('prolet-thumbs') === 'swapped'; } catch { /* storage blocked */ }
const walkSide = (x: number) => (swapped ? x > innerWidth * 0.55 : x < innerWidth * 0.45);
function stopWalking() { held.clear(); stick = null; gaze = null; runOn = false; restStick(); }
/** The stick waits in its corner while there is somewhere to go. */
function restStick() {
  const el = $('#stick'), rest = touch && playing && me.table === null && (me.car === null || me.carSeat === 0) && menu.hidden && !busyPanel() && chatForm.hidden && atlasBox.hidden && !!deep();
  if (stick) return;
  if (el.hidden === rest) el.hidden = !rest;
  if (!el.classList.contains('rest')) { el.classList.add('rest'); el.classList.remove('lock'); el.style.left = el.style.top = ''; $('#stick i').style.transform = ''; }
  if (el.classList.contains('on') !== runOn) el.classList.toggle('on', runOn);
}
function thumbs() { document.body.classList.toggle('swapped', swapped); $('#thumbs').textContent = swapped ? 'Палци: лево гледаш, десно одиш' : 'Палци: лево одиш, десно гледаш'; }
$('#thumbs').hidden = !touch; thumbs();
$('#thumbs').addEventListener('click', () => { swapped = !swapped; try { localStorage.setItem('prolet-thumbs', swapped ? 'swapped' : ''); } catch { /* storage blocked */ } thumbs(); stopWalking(); });
/** The jump button; at the wheel it is the handbrake for as long as it is held. */
$('#jump').addEventListener('pointerdown', (e) => { e.preventDefault(); lastInput = Date.now(); if (me.car !== null) { $('#jump').setPointerCapture(e.pointerId); held.add('Space'); } else jump(); });
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) $('#jump').addEventListener(ev, () => held.delete('Space'));
$('#jump').addEventListener('contextmenu', (e) => e.preventDefault());
/** The whole screen, on its side. iPhones allow neither, so there the page asks to be turned, see #turn. */
async function wide() {
  if (!touch || APP) return; // the app has the whole screen already, and iOS closes an app whose page asks for more
  try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch { /* not on this phone */ }
  try { await (screen.orientation as ScreenOrientation & { lock?: (to: string) => Promise<void> }).lock?.('landscape'); } catch { /* not on this phone */ }
}
$('#turn-full').hidden = APP || !document.fullscreenEnabled;
homescreen($('#join-form'), $('#turn-full'));
$('#turn-full').addEventListener('click', () => { $('#turn-full').blur(); void wide(); });
const typing = () => document.activeElement instanceof HTMLInputElement;

window.addEventListener('keydown', (e) => {
  lastInput = Date.now();
  if (!playing || reading() || e.ctrlKey || e.metaKey || e.altKey) return;
  if (typing()) { if (e.code === 'Escape') closeChat(); return; }
  if (!$('#blocker').hidden) return;
  if (friends.wheel.key(e)) return;
  if (finder.open && !$('#photo').hidden && /^(Escape|Space|Enter)$/.test(e.code)) { e.preventDefault(); if (!e.repeat) $('#photo').hidden = true; return; }
  if (finder.key(e.code, e.repeat)) return e.preventDefault();
  if (e.code === 'Tab') { e.preventDefault(); if (!e.repeat) { closeAtlas(); board.press(performance.now()); } return; }
  if (board.open && e.code === 'Escape') return board.close();
  if (e.code === 'KeyP') { if (!e.repeat) togglePhone(); return; }
  if (e.code === 'KeyZ' && mobile.asks) return net.send({ t: 'phone', do: 'end' });
  if (mobile.open && e.code === 'Escape') return mobile.back();
  if (!atlasBox.hidden) { if (e.code === 'Escape') return closeAtlas(); if (e.code === 'Enter' && document.activeElement instanceof HTMLButtonElement) return; if (/^(Equal|NumpadAdd)$/.test(e.code)) return atlas.zoom(1.3); if (/^(Minus|NumpadSubtract)$/.test(e.code)) return atlas.zoom(1 / 1.3); }
  if (!menu.hidden && /^Digit[1-9]$/.test(e.code)) return order(Number(e.code.slice(5)) - 1);
  if (!menu.hidden && FOOD_KEYS.includes(e.code)) return eat(FOOD_KEYS.indexOf(e.code));
  if (kiosk && e.code === 'Escape') { kiosk = false; return; }
  if (e.code === 'Space' && me.car !== null) { e.preventDefault(); held.add('Space'); return; }
  if (!voiceMenu.hidden) { if (/^Digit[1-6]$/.test(e.code)) return pickVoice(Number(e.code.slice(5)) - 1); if (e.code === 'Escape') { voiceMenu.hidden = true; return; } }
  if (ask.open) { if (/^Digit[1-9]$/.test(e.code)) return ask.pick(Number(e.code.slice(5)) - 1); if (e.code === 'Escape') return ask.close(); }
  if (!$('#photo').hidden && e.code === 'Escape') { $('#photo').hidden = true; return; }
  if (bag.open) { if (/^Digit[1-9]$/.test(e.code)) return bag.pick(Number(e.code.slice(5)) - 1); if (e.code === 'Escape') return toggleBag(); }
  if (!stations.hidden) { if (/^Digit[1-8]$/.test(e.code)) return choose(Number(e.code.slice(5)) - 1); if (e.code === 'Escape') { stations.hidden = true; return; } }
  if (e.code === 'Space' && me.table === null) { e.preventDefault(); if (document.activeElement instanceof HTMLButtonElement) document.activeElement.blur(); if (!e.repeat) jump(); return; }
  if (/^(Equal|NumpadAdd)$/.test(e.code)) return zoomBy(1);
  if (/^(Minus|NumpadSubtract)$/.test(e.code)) return zoomBy(-1);
  // Physical keys, so WASD also works with a Macedonian layout
  if (MOVES[e.code]) {
    e.preventDefault();
    if (me.table !== null && !(deep() && TURNS[e.code])) { if (!e.repeat) toast('Притисни E за да станеш од маса'); return; }
    if (me.car !== null && me.carSeat !== 0 && !(deep() && TURNS[e.code])) { if (!e.repeat) toast('Само возачот управува. Со E излегуваш.'); return; }
    held.add(e.code);
    return;
  }
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { held.add('Shift'); return; }
  if (e.repeat || document.activeElement instanceof HTMLButtonElement && (e.code === 'Enter' || e.code === 'Space')) return;
  if (e.code === 'KeyE') { e.preventDefault(); tableAction(); }
  if (e.code === 'KeyM') { if (atlasBox.hidden) openAtlas(); else closeAtlas(); }
  if (e.code === 'KeyK') void talkDown();
  if (e.code === 'KeyN') setWhisper(!me.whisper);
  if (e.code === 'KeyI') void invite();
  if (e.code === 'KeyR' && !APP) { if (me.car !== null) carDial(); else toggleMusic(); }
  if (e.code === 'KeyL') toggleLaptop();
  if (e.code === 'KeyY') yell();
  if (e.code === 'KeyF') toggleSiren();
  if (e.code === 'KeyQ') toggleBag();
  if (e.code === 'KeyH') highFive();
  if (e.code === 'KeyO') chairKey();
  if (e.code === 'KeyG') friends.key();
  if (e.code === 'KeyZ') friends.answer(false);
  if (e.code === 'KeyX') strike();
  if (e.code === 'KeyC') finder.toggle();
  if (e.code === 'KeyB') toggleBank();
  if (e.code === 'KeyJ') openWork();
  if (e.code === 'KeyV') toggleView();
  if (e.code === 'Enter' || e.code === 'KeyT') { e.preventDefault(); openChat(); }
});
window.addEventListener('keyup', (e) => { if (e.code === 'Tab') board.release(performance.now()); if (e.code === 'KeyK') talkUp(); held.delete(e.code); if (e.code.startsWith('Shift')) held.delete('Shift'); });
window.addEventListener('blur', () => { board.lost(); talkUp(); fingers.clear(); pinch = null; stopWalking(); });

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
    // In 3D two thumbs walk and look, so only two fingers that land together change the distance
    // and close to each other: two thumbs at the sides are walking and looking
    const first = stick ? performance.now() - stick.at < 300 && !stick.dx && !stick.dy : !!gaze && gaze.far < 12 && performance.now() - gaze.at < 300;
    if (fingers.size === 2 && deep() && first && spread() < innerWidth * 0.4) { gaze = null; stopWalking(); pinch = { apart: Math.max(20, spread()), size: 0 }; }
    else if (fingers.size === 2 && !(deep() && (stick || gaze))) { stopWalking(); pinch = { apart: Math.max(20, spread()), size: renderer.fit(canvas.width, canvas.height) + renderer.zoom }; }
    if (fingers.size > 1 && (pinch || !deep())) return;
  }
  if (deep()) {
    canvas.setPointerCapture(e.pointerId);
    // Left thumb walks, right thumb looks around; a mouse only looks
    if (e.pointerType !== 'mouse' && walkSide(e.clientX) && me.table === null && !stick) return startStick(e);
    gaze ??= { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0, at: performance.now() };
    return;
  }
  if (e.pointerType === 'mouse' && friends.tap(e.clientX, e.clientY)) return;
  if (me.table !== null) { if (e.pointerType !== 'mouse') friends.tap(e.clientX, e.clientY, true); return; }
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
  if (bar && x > COUNTER.x0 - 1.2 && x < COUNTER.x1 + 1 && y > COUNTER.y0 - 1.5 && y < COUNTER.y1 + 1) { if (!ask.open) talkToBartender(); return true; }
  if (near !== null) {
    const t = world.tables[near];
    if (x > t.x - 1 && x < t.x + t.w + 1 && y > t.y - 2.2 && y < t.y + t.h + 1.2) { sit(near); return true; }
  }
  return false;
}
function startStick(e: PointerEvent) {
  runOn = false;
  const el = $('#stick'); el.hidden = false; el.classList.remove('rest', 'on', 'lock');
  stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, at: performance.now() };
  Object.assign(el.style, { left: `${e.clientX}px`, top: `${e.clientY}px` });
  $('#stick i').style.transform = '';
}
canvas.addEventListener('pointermove', (e) => {
  if (fingers.has(e.pointerId)) fingers.set(e.pointerId, [e.clientX, e.clientY]);
  if (pinch && deep()) { const now = Math.max(20, spread()); const v = deep()!; v.zoom(pinch.apart / now); $('#world').dataset.dist = String(v.dist); pinch.apart = now; return; }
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
  stick.lock = (me.car !== null || !!deep()) && dy < -105 && Math.abs(dx) < 60; $('#stick').classList.toggle('lock', stick.lock);
});
for (const ev of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(ev, (e) => { fingers.delete(e.pointerId); if (fingers.size < 2 && pinch) { pinch = null; save(); }
  if (gaze?.id === e.pointerId) {
    if (gaze.far <= 8 && ev === 'pointerup' && performance.now() - gaze.at < 500 && !friends.tap(e.clientX, e.clientY, e.pointerType !== 'mouse')) { const p = solid?.pick(e.clientX, e.clientY); if (p) tap(...p); }
    gaze = null; canvas.style.cursor = '';
  }
  // A short tap where a thumb could have walked
  if (stick?.id === e.pointerId && ev === 'pointerup' && !stick.dx && !stick.dy && performance.now() - stick.at < 350 && friends.tap(e.clientX, e.clientY, true)) return;
  if (stick?.id === e.pointerId) { const g = gaze, on = stick.lock && me.car === null && ev === 'pointerup'; stopWalking(); gaze = g; runOn = !!on; } });

/* ---------- loop ---------- */

let dpr = 1, view = [0, 0], last = performance.now(), sentAt = 0, sentMoving = false, slowAt = 0, placeName = '';

function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(canvas.clientWidth * dpr);
  canvas.height = Math.round(canvas.clientHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

/** The camera stays behind the car, unless you just looked around; a passenger can turn it with the arrows. */
function behindCar(a: number, dt: number, now: number, drives?: { v: number; gas: number }) {
  const v = deep();
  if (!v) return;
  if (me.carSeat !== 0) for (const k of held) if (TURNS[k]) { v.turn(TURNS[k] * dt * 2.1, 0); lookedAt = now; }
  if (gaze && gaze.far > 5) lookedAt = now; // a finger that rests still holds the look
  // Standing, the look stays where it was put; the first time behind the wheel it swings behind the car
  if (drives) return v.drive(a, onMoped() ? Math.max(0, drives.v) : drives.v, drives.gas, wheelAt, now - lookedAt < (touch ? 900 : 1200) || (lookedAt > satAt && Math.abs(drives.v) < 0.5), dt);
  if (now - lookedAt > 1500) v.chase(a, dt);
}
let carSentAt = 0, carSentV = 0, wheelAt = 0, dazed = 0;
/** Another car pushes mine. */
const shove = { x: 0, y: 0 };
const health = new Health((loud) => sound.effect('heart', fx.heart, loud));
/** What my body asks for. A touch on one says what helps; the closest toilet is shown on the map. */
const asks_of = new Asks((i, helps) => {
  if (i !== WC) return toast(helps);
  if (!playing || jailed) return;
  const [name, [x, y]] = [...TOILETS].sort((a, b) => Math.hypot(a[1][0] + OX - me.x, a[1][1] + OY - me.y) - Math.hypot(b[1][0] + OX - me.x, b[1][1] + OY - me.y))[0]; guide(`тоалет: ${name}`, x + OX, y + OY);
});
/** A drink I have not touched yet; when I lift it, and the thirds of my plate eaten so far. */
let fullCup = false, sipAt = 0, sipTold = false, bitten = 0;
/** Frame of my first sip, or null; tells the server what goes into the mouth. */
function mySip(now: number, has: boolean, plate: { left: number; for: number } | null): number | null {
  if (!plate?.left || plate.for < 1500) bitten = 0; else { const n = THIRDS - plate.left + 1; if (n > bitten) { bitten = n; net.send({ t: 'swallow', what: 'food' }); } }
  if (!has) { sipAt = 0; return null; }
  if (!sipAt) { if (fullCup) { sipAt = now + 900; sipTold = false; } return null; }
  const t = now - sipAt, f = sipFrame(t); if (t >= AT_MOUTH && !sipTold) { sipTold = true; net.send({ t: 'swallow', what: 'drink' }); }
  if (t > 0 && f === null) sipAt = 0; return f;
}
let relief = 0;
function relieve() {
  if (relief) return; if (asks_of.now && asks_of.now[WC] > 96) return toast('Не ти се оди сега.');
  stopWalking(); const at = [me.x, me.y], mine = (relief = window.setTimeout(() => {
    if (relief !== mine) return; relief = 0; if (!playing || Math.hypot(me.x - at[0], me.y - at[1]) > 1.2) return toast('Уште не заврши!');
    net.send({ t: 'move', x: me.x, y: me.y, d: me.dir, m: false }); net.send({ t: 'wc' }); sound.effect('flush', fx.flush, 0.3); toast('Ах, олеснување. Измиј раце!');
  }, SITS));
}
function fainted(x: number, y: number) {
  crossing = undefined; impact.cancel(); health.faint(); leaving = null; closePanels(); stopWalking(); held.clear(); Object.assign(me, { x, y, vx: 0, vy: 0, moving: false }); others.get(myId)?.body.place(x, y);
  setTimeout(() => toast('Се онесвести. Докторот те донесе во Пролет: одмори малку.'), 1500);
}
const impact = new Impact(), dash = new Dash(), calm = matchMedia('(prefers-reduced-motion: reduce)');
/** What a crash feels like, v in m/s. */
function jolt(v: number, far = 0, side = 0) {
  const loud = Math.min(1, v / 14) * Math.max(0, 1 - far / 70) ** 2;
  if (loud > 0.02) sound.effect(v > 8 ? 'crash' : 'bump', v > 8 ? fx.crash : fx.bump, loud * 0.8, side);
  if (far > 4 || calm.matches) return;
  const s = Math.min(16, v * 0.9), step = (k: number) => ({ transform: `translate(${((Math.random() - 0.5) * 2 * s * k).toFixed(1)}px, ${((Math.random() - 0.5) * 2 * s * k).toFixed(1)}px) scale(${(1 + (s * k) / 420).toFixed(3)})` });
  canvas.animate([step(1), step(0.8), step(0.5), step(0.25), { transform: 'none' }], 330);
  if (touch) navigator.vibrate?.(Math.min(120, v * 7));
}
function crashNear(m: { x: number; y: number; v: number; o?: number; vx: number; vy: number }) {
  const mine = me.car !== null && me.car === m.o, far = mine ? 0 : Math.hypot(m.x - me.x, m.y - me.y);
  jolt(m.v, far, sideOf(m.x, m.y));
  if (mine && me.carSeat === 0) { shove.x = m.vx; shove.y = m.vy; toast(falls(m.v * 0.6) && onMoped() ? 'Те соборија од мопедот!' : 'Некој те удри со кола!'); }
}
let slide = rolling(), slideOf = -1, /** when I took the wheel */ satAt = 0;
/** At the wheel: the car moves here and the server is told; as a passenger: ride along. */
function ride(dt: number, now: number) {
  me.moving = false; me.vx = me.vy = 0;
  const c = cars.get(me.car!);
  if (!c) return;
  if (me.carSeat !== 0) { const at = carAt(c, now); me.x = at.x; me.y = at.y; behindCar(at.a, dt, now); return; }
  let gas = -(stick?.dy ?? 0), steer = stick?.dx ?? 0;
  for (const k of held) if (MOVES[k]) { steer += MOVES[k][0]; gas -= MOVES[k][1]; }
  gas = Math.max(-1, Math.min(1, gas)); steer = Math.max(-1, Math.min(1, steer));
  if (now < dazed || street.holds) gas = 0;
  const a = c.a;
  wheelAt += (steer - wheelAt) * (1 - Math.exp(-dt * 8)); // hands need a moment to turn the wheel
  if (Math.abs(wheelAt) < 0.01) wheelAt = 0;
  if (slideOf !== c.id) { satAt = now; slideOf = c.id; slide = rolling(); }
  const loose = Math.abs(slide.side) > SQUEALS; // whoever slides steers alone
  steerOn(c, slide, dt, gas, loose || held.has('Space') ? wheelAt : assist(world, cars.values(), c, dt, wheelAt, Math.abs(gas) < 0.6), held.has('Space'), slope(c.x, c.y, Math.sin(c.a), -Math.cos(c.a)), held.has('Shift') || !!stick?.lock || (!!stick && street.racing && gas > 0.7), c.id === PATROL.id ? undefined : street.tune(fit(wearOf(c.id), engineOf(c.color).top), c), weather(Date.now()).wet);
  const flank = slip(world, cars.values(), c, slide, dt); if (flank > 3) { net.send({ t: 'crash', v: flank }); jolt(flank); }
  mountain.sign(c.x, c.y, c.v); dash.wear(c.id === PATROL.id ? { ...wearOf(c.id), fuel: 1 } : wearOf(c.id)); pumps(c);
  const v = c.v, hit = roll(world, cars.values(), c, dt, a);
  if (hit > 2.5) {
    slide = rolling();
    // Thrown back a little, and it takes a moment to find the pedal again
    const dir = Math.sign(v), fx = Math.sin(c.a) * dir, fy = -Math.cos(c.a) * dir, nose = outline(c.x + fx * 0.8, c.y + fy * 0.8, c.a, 0, sizeOf(c.color)), o = [...cars.values()].find((q) => q !== c && Math.hypot(q.x - c.x, q.y - c.y) < 7 && (nose.some(([x, y]) => inCar(q, x, y)) || outline(q.x, q.y, q.a, 0, sizeOf(q.color)).some(([x, y]) => inCar({ x: c.x + fx * 0.8, y: c.y + fy * 0.8, a: c.a, color: c.color }, x, y))));
    c.v = -dir * Math.min(4, hit * 0.22); if (hit > 5) dazed = now + 420;
    net.send({ t: 'crash', v: dir * hit, ...(o && { o: o.id }) }); jolt(hit);
  }
  if (Math.abs(shove.x) + Math.abs(shove.y) > 0.3) { const x = c.x + shove.x * dt, y = c.y + shove.y * dt; if (crashes(world, cars.values(), c.id, x, y, c.a, c.color)) shove.x = shove.y = 0; else { c.x = x; c.y = y; if (c.v === 0) carSentV = 1; } const k = Math.exp(-dt * 4); shove.x *= k; shove.y *= k; }
  tally.add('driven', Math.hypot(c.x - me.x, c.y - me.y));
  me.x = c.x; me.y = c.y;
  behindCar(c.a, dt, now, { v: c.v, gas });
  const goes = c.v || slide.side;
  if ((goes !== 0 && now - carSentAt > 70) || (goes === 0 && carSentV !== 0)) {
    carSentAt = now; carSentV = goes;
    net.send({ t: 'drive', c: c.id, x: c.x, y: c.y, a: c.a, v: c.v, k: Math.round(now) });
  }
}
/** Whoever stops at the pumps is asked what they need, once. */
let asksAtPump = true;
function pumps(c: Car) {
  const s = Math.abs(c.v) < 0.3 ? stationAt(c.x, c.y) : undefined; if (!s) { if (!stationAt(c.x, c.y)) asksAtPump = true; return; } if (!asksAtPump || busyPanel()) return;
  const w = wearOf(c.id), fuel = c.id === PATROL.id ? 0 : fuelCosts(w), mend = fixCosts(w); if (fuel < 2 && !mend) return;
  asksAtPump = false; const serve = (what: 'fuel' | 'fix') => { net.send({ t: 'service', what }); setTimeout(() => { asksAtPump = true; }, 600); };
  ask.show(s.name, mend > 60 ? (onMoped() ? 'Леле, што се случи со мопедот? Ќе го средиме.' : 'Леле, што се случи со колата? Ќе ја средиме.') : 'Добар ден! Што да биде?', null, [...(fuel >= 2 ? [{ text: 'Наполни резервоар', note: `${fuel} ден`, run: () => serve('fuel') }] : []), ...(mend ? [{ text: onMoped() ? 'Поправи го мопедот' : 'Поправи ја колата', note: `${mend} ден`, run: () => serve('fix') }, ...(onMoped() ? [] : trade.fixers(mend))] : []), { text: 'Ништо, фала', run: () => {} }], me);
}
/** The next station of the radio in this car; after the last one it is off. */
function carDial() {
  if (me.car === null) return; const s = carTunes.get(me.car); sound.unlock(); net.send({ t: 'carRadio', s: s === undefined ? 0 : s + 1 < STATIONS.length ? s + 1 : null });
}
/** Hears the radio of my car, or, dull and quiet, that of one close by. */
function carMusic(talking: boolean, now: number) {
  let id = me.car !== null && carTunes.has(me.car) ? me.car : null, far = 0;
  if (id === null) { far = 17; for (const c of carTunes.keys()) { const q = cars.get(c); if (!q || c === me.car) continue; const at = carAt(q, now), d = Math.hypot(at.x - me.x, at.y - me.y); if (d < far) { far = d; id = c; } } }
  if (id !== null) { quietAt = now; carRadio.play(carTunes.get(id)!); } else if (carRadio.state !== 'off' && now - quietAt > 4000) carRadio.stop();
  carRadio.volume = radio.volume; carRadio.mix(id === null ? 99 : 0, talking, id === me.car ? 1.15 : 0.45 * (1 - far / 17) ** 1.6);
}
/** Walls, and parked cars unless I am standing inside one already. */
function solidFor(x: number, y: number) {
  if (jammed(world, x, y)) return true;
  for (const c of cars.values()) if (Math.abs(c.x - x) < 3 && Math.abs(c.y - y) < 3 && inCar(c, x, y, 0.25) && !inCar(c, me.x, me.y, 0.25)) return true;
  return false;
}

/** Everybody who stands or walks here is in the way, but only softly. */
function bodies(dt: number, now: number, mine?: Motion) {
  if (Math.hypot(me.vx, me.vy) < 0.3) return;
  const meet = (x: number, y: number, p?: Body) => {
    if (Math.abs(x - me.x) > 0.6 || Math.abs(y - me.y) > 0.6) return;
    const hit = against(me, me.x, me.y, x, y, dt); if (!hit || hit.v < BUMP || now - bumpedAt < 700) return;
    bumpedAt = now; if (!calm.matches) impact.hit(now, hit.v, hit.v > 4.8 ? { dx: hit.dx, dy: hit.dy, foot: hit.dy * Math.sin(mine?.angle ?? 0) - hit.dx * Math.cos(mine?.angle ?? 0) > 0.25 ? 1 : 0 } : undefined);
    sound.effect('thump', fx.thump, Math.min(0.8, hit.v / 8), 0); if (touch) navigator.vibrate?.(Math.min(60, hit.v * 8));
    if (p) { p.carHit = { at: now, vx: hit.dx * hit.v * 1.6, vy: hit.dy * hit.v * 1.6 }; net.send({ t: 'move', x: me.x, y: me.y, d: me.dir, m: true }); net.send({ t: 'bump', to: p.id, v: hit.v }); }
  };
  for (const p of others.values()) if (p.id !== myId && p.car == null && p.table === null && !p.asleep) meet(p.body.x, p.body.y, p);
  for (const r of regulars.list) if (r.table === null) meet(r.body.x, r.body.y); for (const g of work.guests.values()) if (g.table === null) meet(g.body.x, g.body.y);
  meet(waiter.x, waiter.y); for (const p of [CABBIE, BAZHO, GOKA, CLAUS]) meet(p.x, p.y);
}
/** Somebody ran into somebody. */
function bumped(m: { id: string; to: string; vx: number; vy: number }) {
  if (m.id === myId) return; const q = others.get(m.to); if (!q) return;
  q.carHit = { at: performance.now(), vx: m.vx * 1.6, vy: m.vy * 1.6 };
  const [loud, side] = m.to === myId ? [1, 0] : from(q.body.x, q.body.y, 14); sound.effect('thump', fx.thump, loud * Math.min(0.8, Math.hypot(m.vx, m.vy) / 8), side);
  if (m.to === myId) { me.vx += m.vx * 0.5; me.vy += m.vy * 0.5; if (touch) navigator.vibrate?.(50); }
}

/** On the sledge and on the lift: something else moves me. */
function sled(dt: number, now: number, body?: Motion) {
  crossing = undefined; impact.cancel(); runOn = false; let gas = -(stick?.dy ?? 0), steer = stick?.dx ?? 0; for (const k of held) if (MOVES[k]) { steer += MOVES[k][0]; gas -= MOVES[k][1]; } if (held.has('Space')) gas = -1;
  const a = mountain.move(dt, now, Math.max(-1, Math.min(1, steer)), Math.max(-1, Math.min(1, gas))); if (body) { body.place(me.x, me.y); body.angle = a; }
  const v = deep(); if (v) { v.feel.fast += (0 - v.feel.fast) * (1 - Math.exp(-dt * 5)); if (now - lookedAt > 1200 && !finder.open) v.chase(Math.PI - a, dt); }
  sentAt = now; sentMoving = me.moving;
}
function walk(dt: number, now: number, body?: Motion) {
  if (mountain.away) { me.vx = me.vy = 0; me.moving = false; return; }
  // The ones that drive by themselves are where one sees them, also for whoever runs into them
  for (const c of cars.values()) if (isTraffic(c.id)) { const { x, y, a } = carAt(c, now); c.x = x; c.y = y; c.a = a; }
  dash.draw(me.car !== null && me.carSeat === 0 ? cars.get(me.car)?.v ?? 0 : null, dt, me.x, me.y, engineOf(cars.get(me.car ?? -1)?.color ?? 0));
  if (me.car !== null || me.table !== null || calm.matches) impact.cancel();
  // A forced move (travel, boarding, sitting or respawning) takes precedence.
  if (crossing && (me.car !== null || me.table !== null || me.x !== crossing.x || me.y !== crossing.y)) crossing = undefined;
  if (me.car !== null) return ride(dt, now); if (mountain.rides && me.table === null) return sled(dt, now, body);
  const v = deep(); if (runOn && (!v || me.table !== null)) runOn = false;
  let [dx, dy] = walkInput(v); if (now - (fell.get(myId) ?? -1e9) < FALL.down) dx = dy = 0; // still on the ground
  ajvar.keep(); const led = friends.steer(dx, dy, now); if (led) [dx, dy] = led;
  const len = Math.hypot(dx, dy), free = me.table === null && !body?.busy;
  // Pushing the stick all the way runs, like Shift
  const speed = !free || len < 0.05 ? 0 : chairs.held(myId) !== undefined ? GO * 0.8 * (stick ? Math.min(1, len * 1.3) : 1) : held.has('Shift') || runOn || led?.[2] || (stick && len > 0.92) ? RUN : GO * (stick ? Math.min(1, len * 1.3) : 1), climb = speed ? legs(slope(me.x, me.y, dx, dy)) : 1; // uphill takes longer
  legsNow = climb * rush.times(now) * pace(asks_of.now) * health.pace * friends.football.pace(speed > GO, dt, now);
  const leapt = others.get(myId)?.leapt ?? -Infinity, flying = !crossing && now - leapt < LEAP * LANDS && !others.get(myId)?.over;
  if (!flying && !crossing && landedAt < leapt) { landedAt = now - 20; if (v && !calm.matches) v.feel.sink = 0.03 + Math.min(0.05, Math.hypot(me.vx, me.vy) * 0.006); if (hopAsked) { jump(); return walk(0, now, body); } }
  if (free) push(me, dt, dx, dy, speed * legsNow, RUN * legsNow, flying, now - landedAt); else me.vx = me.vy = 0;
  if (free && !crossing && !led) bodies(dt, now, body);
  if (v) v.feel.fast += ((calm.matches ? 0 : Math.max(0, Math.min(1, (Math.hypot(me.vx, me.vy) - 4) / 7))) - v.feel.fast) * (1 - Math.exp(-dt * 5));
  me.moving = free && (speed > 0 || Math.hypot(me.vx, me.vy) > 0.25);
  if (crossing) {
    const { path, at, ms } = crossing, phase = (now - at) / ms, [, over, , down] = beatsOf(path);
    const { end } = path;
    // Keep a committed arc when the stick is released. If the landing fills
    // before takeoff, stay on the original side instead of entering a car.
    const gone = path.car !== undefined && Math.abs(cars.get(path.car)?.v ?? 0) > 0.4, busy = phase < over && ((path.table !== undefined && occupiedBench(path.table)) || gone || unsafeVault(end.x, end.y));
    const point = busy ? path.start : vaultPoint(path, phase);
    tally.add('walked', Math.hypot(point.x - me.x, point.y - me.y));
    me.x = crossing.x = point.x; me.y = crossing.y = point.y;
    me.dir = Math.abs(path.dx) > Math.abs(path.dy) ? (path.dx > 0 ? 2 : 1) : path.dy > 0 ? 0 : 3;
    me.vx = me.vy = 0;
    me.moving = !busy && phase < down;
    if (!me.moving) { if (!busy) { me.vx = path.dx * crossing.v; me.vy = path.dy * crossing.v; } crossing = undefined; } // and on they run
  } else if (me.moving) {
    const nx = me.x + me.vx * dt, ny = me.y + me.vy * dt, ox = me.x, oy = me.y;
    const { x, y } = glide(world, ox, oy, nx - ox, ny - oy, cars.values());
    const next = v?.barriers.slide(ox, oy, x, y);
    if (next && (next.x !== x || next.y !== y)) {
      if (!solidFor(next.x, next.y)) { me.x = next.x; me.y = next.y; }
    } else { me.x = x; me.y = y; }
    if (v) { const w = v.walk(ox, oy, me.x, me.y); me.x = w.x; me.y = w.y; }
    if (dt > 0 && (me.x !== nx || me.y !== ny)) {
      // In a jump the hands get hold of what the body runs into
      const p = flying && len > 0.05 && now - leapt > 120 ? others.get(myId) : undefined; if (p && getOver(p, dx, dy, now, 0.6)) return;
      if (!calm.matches) impact.contact(now, me.vx, me.vy, (nx - me.x) / dt, (ny - me.y) / dt, speed === RUN, body?.angle);
      // A correction out of an overlapping spawn must not launch the player.
      const scale = Math.min(1 / dt, Math.hypot(me.vx, me.vy) / Math.max(1e-6, Math.hypot(me.x - ox, me.y - oy)));
      me.vx = (me.x - ox) * scale; me.vy = (me.y - oy) * scale;
      me.moving = Math.hypot(me.vx, me.vy) > 0.05;
    }
    tally.add('walked', Math.hypot(me.x - ox, me.y - oy));
    if (speed) me.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 2 : 1) : dy > 0 ? 0 : 3;
  } else me.vx = me.vy = 0;
  if (v) {
    for (const k of held) if (TURNS[k]) { v.turn(TURNS[k] * dt * 2.1, 0); lookedAt = now; }
    // The camera swings behind you by itself, unless you just looked around
    if (me.moving && !finder.open && now - lookedAt > 1200 && !navigator.webdriver) v.follow(me.vx, me.vy, dt);
  }
  if ((me.moving && now - sentAt > 90) || me.moving !== sentMoving) {
    sentAt = now; sentMoving = me.moving;
    if (me.table === null) net.send({ t: 'move', x: me.x, y: me.y, d: me.dir, m: me.moving });
  }
}

function findNear() {
  if (me.table !== null || me.car !== null) return null;
  let best: number | null = null, dist = 1.9;
  for (const t of world.tables) {
    const d = Math.hypot(Math.max(t.x - me.x, 0, me.x - t.x - t.w), Math.max(t.y - me.y, 0, me.y - t.y - t.h));
    if (d < dist) { dist = d; best = t.id; }
  }
  return best;
}

/** A foot comes down: mine always, those of others only close by. */
function footstep(mine: boolean, b: Motion, hard = 1) {
  const d = mine ? 0 : Math.hypot(b.x - me.x, b.y - me.y);
  if (d < 9) ambient.step(footOn(world, b.x, b.y), (mine ? 0.5 : (1 - d / 9) ** 1.6) * Math.min(1.5, 0.55 + b.speed * 0.13) * hard, mine ? 0 : sideOf(b.x, b.y));
}
let lift = 0; // an open menu covers the bottom of the screen, so the picture moves up a little
let beats = 0; const pacer = new Pacer();
function frame(now: number) {
  requestAnimationFrame(frame);
  solid?.blink(now);
  // As many pictures as the view can draw and the screen can show; 30 a second while another window is in front or nothing moves
  const gap = (document.hasFocus() || navigator.webdriver) && !(playing && !held.size && !stick && !runOn && !gaze && deep()?.calm) ? deep()?.gap ?? 1000 / 60 : 1000 / 30;
  if (!pacer.go(now, gap, !!(held.size || stick || gaze || runOn))) return;
  if (touch && loadingSolid && !solid && now - last < 250) return; // nobody sees it behind the waiting screen, and the town is ready sooner
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const actors: Actor[] = [];
  let camX = me.x, camY = me.y;
  lift += ((!menu.hidden || busyPanel() || sheet ? 1 : 0) - lift) * (1 - Math.exp(-dt * 6));

  astride.clear();
  if (playing) {
    const mine = others.get(myId)?.body, clock = Date.now();
    travel(now); walk(dt, now, mine);
    const b = me.table === null && me.car === null && !mine?.busy && atBar(me.x, me.y), n = mine?.busy || b ? null : findNear();
    if (n !== near || b !== bar) { near = n; bar = b; if (!b) stations.hidden = true; drawHotbar(); }
    if (ask.open && Math.hypot(me.x - ask.spot.x, me.y - ask.spot.y) > 1.1) ask.close();
    drawJob(now); street.update(now); rush.draw($('#hud'), now); mobile.update(now); nudge.place(now, street.racing || busyPanel() || mobile.open || friends.wheel.open || !menu.hidden || !atlasBox.hidden || board.open);
    if (touch) { restStick(); const on = me.table === null && !mountain.rides && !mountain.away && (me.car === null || me.carSeat === 0) && chatForm.hidden && menu.hidden && !busyPanel(), el = $('#jump'); if (el.hidden === on) el.hidden = !on; const brake = me.car !== null; if (brake !== braking) { braking = brake; icon('#jump', brake ? brakeIcon() : jumpIcon()); el.setAttribute('aria-label', brake ? 'Рачна кочница' : 'Скок'); } }
    for (const p of others.values()) {
      if (p.id === myId) Object.assign(p, { x: me.x, y: me.y, dir: me.dir, moving: me.moving, mic: me.mic, table: me.table, car: me.car, carSeat: me.carSeat });
      else if (p.car != null) { const c = cars.get(p.car); if (c) { const at = carAt(c, now); p.x = at.x; p.y = at.y; p.track.reset(at.x, at.y, now); } /* heard from where the car is */ }
      const b = p.body;
      { const was = b.cycle; b.update(dt, p.id === myId ? me : p.track.at(now)); if (p.car == null && !p.up && !((p.sled ?? 0) > 1) && b.speed > 0.6 && Math.floor(was * 2) !== Math.floor(b.cycle * 2)) footstep(p.id === myId, b); }
      if (p.bubble && now > p.bubbleUntil) p.bubble = undefined;
      p.talking = p.id === myId ? me.mic && sound.talking('me', now) : p.mic && loudness(me, p) > 0 && sound.talking(p.id, now);
      const seated = b.down >= 1 && p.table !== null, served = !seated || p.asleep ? null : cafeOf(p.table) ? (p.drink !== null && p.drink >= 0 ? p.drink : null) : waiter.served.get(p.id) ?? null;
      let { anim, frame } = b.pose(now), sip = null as number | null;
      if (p.job?.drink !== undefined && p.table === null && p.car == null) { const on = b.speed > 0.3; anim = on ? 'traywalk' : 'trayidle'; if (!on) frame = 0; }
      const plate = seated ? waiter.plate(p.id, now) : null;
      const lid = now - p.lidAt < 260 ? 'half' : p.laptop ? 'open' : null;
      // The first sip of a new drink comes as soon as it is there, and only that quenches the thirst; to go, one stops for it
      const cup = served ?? (p.table === null && p.car == null && anim === 'idle' && p.drink !== null && p.drink >= 0 ? p.drink : null);
      if (p.id === myId) sip = mySip(now, cup !== null, plate); if (sip === null && served === null && cup !== null) sip = sipping(p.id, clock);
      if (sip !== null) { anim = 'sip'; frame = sip; }
      else if (seated && (p.talking || now < p.yellUntil)) { anim = 'talk'; frame = Math.floor(now / 340) % 4; }
      else if (served !== null && (sip = sipping(p.id, clock)) !== null) { anim = 'sip'; frame = sip; }
      else if (plate?.left && (clock + hash(p.id)) % 5200 < 3600) { anim = 'type'; frame = Math.floor(clock / 230) % 4; } // knife and fork
      else if (seated && lid === 'open') { anim = 'type'; const t = (clock + hash(p.id)) % 7000; frame = t < 5000 ? Math.floor(t / 125) % 4 : 0; } // stops to think now and then
      if (p.car != null || p.table !== null || p.asleep || calm.matches) p.carHit = undefined;
      if (p.car != null) { const c = cars.get(p.car); if (isMoped(c?.color)) (astride.get(p.car) ?? astride.set(p.car, []).get(p.car)!).push(p); continue; } // inside, behind the glass
      const reaction = p.carHit && stagger(p.carHit, now);
      if (p.carHit && !reaction) p.carHit = undefined;
      const togo = p.table === null && p.drink !== null && p.drink >= 0 ? p.drink : null;
      const five = fiveOf(p, now), leap = p.table === null ? leapOf(p, now) : null;
      if (p.id === myId && (reaction || leap || p.asleep || b.seated)) impact.cancel();
      actors.push({
        stumble: p.id === myId ? impact.stumble(now) : undefined, recoil: p.id === myId ? impact.recoil(now) : 0,
        reaction, bruise: bruise(p.hitAt, now), id: p.id, name: p.name, level: p.id === myId ? work.shown : p.level ?? 1, founder: p.founder, chief: p.chief, wed: p.wed, turn: p.shine?.t, outfit: { look: lookFor(p.name, p.look), wear: up(b.x) && !inHut(b.x, b.y) ? (p.wear ?? 0) | JACKET : (p.wear ?? 0) | feastWear(p.wed ?? 0), ...(p.cook ? { apron: '#f1eee6' } : p.trade ? { apron: APRONS[p.trade] } : p.job?.k === 'waiter' && { apron: '#33323c' }), ...((p.cook || p.job || p.trade) && p.apron !== undefined && { apron: CLOTHES.colours[p.apron] }), ...(p.vest && { apron: '#f07818' }) }, x: b.x + (five?.dx ?? 0), y: b.y + (five?.dy ?? 0), anim, frame, heading: five?.angle === undefined ? b.heading : (Math.round(five.angle / (Math.PI / 4)) + 8) % 8, angle: five?.angle ?? b.angle, hand: chairs.held(p.id) !== undefined ? CHAIR : p.hand || (isPress(lookFor(p.name, p.look)) && !seated && p.table === null && !p.leash && togo === null && !p.job?.drink || p.job?.k === 'photo' && p.table === null ? CAMERA : p.hand), aims: now < (p.aimUntil ?? 0) || (p.id === myId && finder.open), raise: five?.raise ?? tumble(p.id, now), leap: leap?.leap, air: leap?.air, over: leap?.over, phase: b.cycle, speed: b.speed, down: b.down, blink: !!p.asleep || blinking(p.id, clock), verified: p.verified, asleep: !!p.asleep,
        seat: b.seated && p.table !== null ? { table: p.table, dir: seatOf(p).dir } : null,
        atTable: p.asleep ? p.table !== null && !world.tables[p.table].bench : p.table !== null || p.mic, mic: p.mic, bank: p.bank, muted: muted.has(p.id), talking: p.talking, bubble: p.bubble,
        plate, laptop: seated ? lid : null, cup: sip === null ? served : null, holds: sip !== null ? { drink: cup!, tray: false } : p.job?.drink !== undefined ? { drink: p.job.drink, tray: true } : togo !== null ? { drink: togo, tray: false } : null,
      });
    }
    if (mine) { camX = mine.x; camY = mine.y; }
    regulars.update(dt, now, clock, new Set([...others.values()].filter((p) => p.table !== null).map((p) => `${p.table}:${p.seat}`).concat([...work.guests.values()].filter((g) => g.table !== null).map((g) => `${g.table}:${g.seat}`)).concat([...chairs.moved.keys()].map((id) => `${chairs.homes[id]?.table}:${chairs.homes[id]?.seat}`))));
    for (const g of work.guests.values()) {
      const b = g.body; b.update(dt, b); let { anim, frame } = b.pose(now), sip = null as number | null; const sits = g.table !== null;
      if (g.say && sits) { anim = 'talk'; frame = Math.floor(now / 340) % 4; } else if (g.drink !== null && (sip = sipping(g.id, clock)) !== null) { anim = 'sip'; frame = sip; }
      actors.push({ id: g.id, name: g.name, outfit: { look: g.look }, x: b.x, y: b.y, anim, frame, heading: b.heading, angle: b.angle, phase: b.cycle, speed: b.speed, down: b.down, blink: blinking(g.id, clock), seat: b.seated && sits ? { table: g.table!, dir: g.dir } : null, atTable: false, mic: false, talking: false, bubble: g.say, cup: sip === null ? g.drink : null, holds: sip === null ? null : { drink: g.drink!, tray: false } });
    }
    for (const r of regulars.list) {
      const b = r.body, seated = b.down >= 1 && r.table !== null, served = !seated ? null : cafeOf(r.table) ? r.drink : waiter.served.get(r.id) ?? null;
      let { anim, frame } = b.pose(now), sip = null as number | null;
      if (seated && r.bubble) { anim = 'talk'; frame = Math.floor(now / 340) % 4; }
      else if (served !== null && (sip = sipping(r.id, clock)) !== null) { anim = 'sip'; frame = sip; }
      actors.push({
        id: r.id, name: r.name, outfit: { look: r.look }, x: b.x, y: b.y, anim, frame, heading: b.heading, angle: b.angle, phase: b.cycle, speed: b.speed, down: b.down, blink: blinking(r.id, clock),
        seat: b.seated && r.table !== null ? { table: r.table, dir: world.tables[r.table].seats[r.seat ?? 0].dir } : null,
        atTable: false, mic: false, talking: false, bubble: r.bubble, cup: sip === null ? served : null, holds: sip === null ? null : { drink: served!, tray: false },
      });
    }
    const seated = awake().filter((p) => p.table !== null && !cafeOf(p.table) && p.body.down >= 1);
    const walker = [...others.values()].find((p) => p.leash && p.car == null);
    dog.leash(walker ? { x: walker.body.x, y: walker.body.y } : null);
    // He begs from the regulars only while no real guest is sitting
    dog.update(dt, now, clock, seated.length ? seated.map((p) => ({ id: p.id, table: p.table!, x: p.x, y: p.y })) : regulars.list.filter((r) => r.table !== null && !cafeOf(r.table) && r.body.down >= 1).map((r) => ({ id: r.id, table: r.table!, x: r.body.x, y: r.body.y })));
    const bankNow = mine ? findBank() : null;
    if (bankNow !== bankUse) {
      bankUse = bankNow; drawHotbar();
      if (bankNow === 'take' && !toldBank) { toldBank = true; toast(`${isOwner(me) ? 'Наполни го лаптопот. Имаш' : `${OWNER} позајмува`} ${BANK}. ${touch ? 'Допри ја батеријата.' : 'Притисни B.'}`); }
    }
    const close = !!mine && !dog.sad && Math.hypot(dog.x - mine.x, dog.y - mine.y) < 2.8;
    if (close !== dogNear) { dogNear = close; $('#s-yell').hidden = !close; }
    waiter.update(dt, now, [...awake().filter((p) => !cafeOf(p.table) && (p.table === null || p.body.down >= 1)).map((p) => ({ id: p.id, name: p.name, table: p.table, x: p.x, y: p.y, drink: p.drink, food: p.food })), ...regulars.list.filter((r) => !cafeOf(r.table) && (r.table === null || r.body.down >= 1)).map((r) => ({ id: r.id, name: r.name, table: r.table, x: r.body.x, y: r.body.y, drink: r.table === null ? null : r.drink, regular: true }))], myId);
    const staff = { seat: null, atTable: false, mic: false, talking: false, npc: true }, j = waiter.bartender;
    actors.push({ ...staff, id: 'waiter', name: waiter.name, outfit: WAITER, x: waiter.x, y: waiter.y, ...waiter.pose(now), heading: waiter.body.heading, phase: waiter.body.cycle, speed: waiter.body.speed, blink: blinking('waiter', clock), bubble: waiter.bubble, holds: waiter.carry === null ? null : { drink: waiter.carry, tray: true } });
    actors.push({ ...staff, ...CABBIE, anim: 'idle', frame: Math.floor(now / 400) % 4, blink: blinking('cabbie', clock), clock: now / 1000 });
    { const sip = sipping('bazho', clock); actors.push({ ...staff, npc: undefined /* a paper cup */, ...BAZHO, anim: sip === null ? 'idle' : 'sip', frame: sip ?? Math.floor(now / 400) % 4, blink: blinking('bazho', clock), holds: { drink: 0, tray: false } }); }
    actors.push({ ...staff, ...CLAUS, anim: 'idle', frame: Math.floor(now / 400) % 4, blink: blinking('claus', clock), bubble: Math.hypot(CLAUS.x - me.x, CLAUS.y - me.y) < 7 && now % 9000 < 3500 ? 'Хо хо хо! Среќна Нова година!' : undefined });
    actors.push({ ...staff, ...GOKA, anim: 'sit', frame: Math.floor(now / 400) % 4, blink: blinking('goka', clock) });
    actors.push({ ...staff, id: 'bartender', name: j.name, outfit: BARTENDER, x: j.x, y: j.y, ...j.pose(now, now), heading: j.heading, blink: blinking('bartender', clock), bubble: j.bubble, holds: j.holding === null ? null : { drink: j.holding, tray: false } });
    if (kiosk && !atStation(me.x, me.y, 1)) kiosk = false;
    const wanted = kiosk || (me.table !== null && !onBench() && (cafeOf(me.table) ? !homes.inside && (me.drink === null || again) && !!mine && mine.down >= 1 : waiter.asking(myId) && !pub.asked));
    if (menu.hidden === wanted) {
      menu.hidden = !wanted;
      if (wanted && sheet) showSheet(false);
      if (wanted) drawMenu();
    }
    { const was = !!use; use = usable(); if (was !== !!use) drawHotbar(); } sirens(now); board.update(now); online.update(now); evening.update(now); wedding.update(now); crews.update(now); shoot.update();
    // On touch screens a button says and does what E does with a keyboard
    const tap = touch && use && menu.hidden && !kiosk && !busyPanel() && !sheet && chatForm.hidden && atlasBox.hidden ? (use.tap === undefined ? use.label : use.tap) : null;
    if (sitButton.hidden !== !tap) sitButton.hidden = !tap;
    if (tap && sitButton.textContent !== tap) sitButton.textContent = tap;
    const beside = !!others.get(myId) && !!nearest(); if (beside === $('#s-five').hidden) $('#s-five').hidden = !beside;
    const seat = chairs.held(myId) !== undefined || freeChair() !== undefined; if (seat === $('#s-chair').hidden) $('#s-chair').hidden = !seat;
    fight.near(me.table === null && me.car === null && !jailed && awake().some((p) => p.id !== myId && p.table === null && p.car == null && Math.hypot(p.body.x - me.x, p.body.y - me.y) < FIST.reach));
    strum(); peering(); snores(now);
    if (togo && !atBar(me.x, me.y, 0.8)) { togo = false; waiter.bartender.forget(); }
  } else {
    // Title screen: drift around the bar
    camX = OX + 12 + Math.sin(now / 9000) * 16;
    camY = OY - 6 + Math.cos(now / 11000) * 11;
  }

  if (now - slowAt > 150) {
    slowAt = now;
    if (playing) {
      drawMini(); pub.update(now);
      const talking = [...others.values()].some((p) => p.talking && (p.id === myId || loudness(me, p) > 0.1));
      radio.mix(pub.song || (me.car !== null && carTunes.has(me.car)) ? 99 : fromBar(me.x, me.y), talking); carMusic(talking, now);
      const tyres = me.car === null || me.carSeat !== 0 ? 0 : Math.min(1, Math.max(0, (Math.abs(slide.side) - SQUEALS * 0.7) / 4));
      ambient.mix({ ...around(me.x, me.y, night, me.car === null ? null : cars.get(me.car)?.v ?? 0, engineOf(cars.get(me.car ?? -1)?.color ?? 0).top, onMoped()), tyres }, talking, (x, y) => sideOf(me.x + x, me.y + y, 1));
      if (++beats % 3 === 0) syncVoice(); else setLevels(sound.known());
      for (const li of document.querySelectorAll<HTMLElement>('#table-panel li')) li.classList.toggle('talking', !!others.get(li.dataset.id === 'me' ? myId : li.dataset.id!)?.talking);
      const p = world.places.find((q) => me.x >= q.x0 && me.x < q.x1 && me.y >= q.y0 && me.y < q.y1);
      if (p && p.name !== placeName) showPlace(p.name, p.sub);
      nap();
    }
  }
  if (!atlasBox.hidden) atlas.draw(small(), pic('roof'), pins(), now);
  const w = canvas.width, h = canvas.height, taken = new Set([...others.values()].map((p) => (p.id === myId ? me.car : p.car)));
  const picture = deep() ?? renderer; renderer.rough = wantSolid && !solid && patience > 0;
  if (picture === renderer) camY += (lift * h * 0.17) / renderer.scale / TILE;
  if (playing) { { evening.dress(actors, now, shoot.row_); crews.dress(actors, now); shoot.dress(actors, now); trade.dress(actors, now); ajvar.dress(actors, now); wedding.dress(actors, now, picture === renderer); pub.dress(actors, picture === renderer); }
  if (playing) friends.dress(actors, now, picture === renderer); mountain.dress(actors, now, dt, picture === renderer); }
  const stray = strayChairs(); if (picture === solid) chairs3?.placeChairs(stray, chairsAt ? Math.min(0.1, (now - chairsAt) / 1000) : 0); if (picture === solid) { pitch3?.roll(friends.football.shown, night); koleda3?.burn(friends.koleda.shown, me.x, me.y, now, night); signs3?.light(night); projects3?.light(night); homes3?.light(night); street3?.lights(street.lights ?? wedding.lights, now, night); wedding3?.show(playing ? wedding.decor() : null); market3?.burn(me.x, me.y, now, night); stage3?.glow(me.x, me.y, now, calm.matches); if (solid) { if (solid.tv && !friends.football.tv) solid.behind([0, -Math.PI / 2, Math.PI / 2, Math.PI][me.dir]); solid.tv = friends.football.tv; } } chairsAt = now;
  const twoWheels = new Map<number, SceneCar>();
  for (const c of cars.values()) if (isMoped(c.color)) {
    const at = carAt(c, now), on = (astride.get(c.id) ?? []).sort((a, b) => (a.carSeat ?? 0) - (b.carSeat ?? 0)), drives = on.some((p) => (p.id === myId ? me.carSeat : p.carSeat) === 0);
    const shown = mopeds.show({ id: c.id, x: at.x, y: at.y, a: at.a, color: c.color, mine: c.id === me.car, lights: drives, box: on.length === 1 && on[0].job?.k === 'deliver' }, on.map((p) => ({ id: p.id, name: p.name, level: p.id === myId ? work.shown : p.level ?? 1, founder: p.founder, turn: p.shine?.t, verified: p.verified, outfit: { look: lookFor(p.name, p.look), wear: (p.wear ?? 0) | feastWear(p.wed ?? 0) }, mic: p.mic, atTable: p.mic, muted: muted.has(p.id), talking: p.talking, bubble: p.bubble })), now);
    twoWheels.set(c.id, { ...shown.car, ...(wear.has(c.id) && { broken: broken(wear.get(c.id)!) }) }); actors.push(...shown.actors);
  }
  if (!(touch && playing && loadingSolid && wantSolid)) picture.draw(ctx, w, h, { // the waiting screen of a phone covers everything
    dog: playing ? { x: dog.x, y: dog.y, heading: dog.heading, bubble: dog.bubble, hint: dogNear && !touch && !dog.leashed ? '[Y] Yell' : undefined, ...dog.pose(now), phase: dog.phase } : null,
    leash: playing && dog.leashed ? (() => { const w = [...others.values()].find((p) => p.leash); return w ? { x: w.body.x, y: w.body.y, dx: dog.x, dy: dog.y } : null; })() : null,
    bursts: bursts = bursts.filter((b) => now - b.at < LASTS[b.kind]),
    actors, sleds: playing ? mountain.sleds : [], me: playing ? myId : null, camX, camY, time: now, night,
    ready: playing && waiter.bartender.ready !== null ? { drink: waiter.bartender.ready, ...READY } : null,
    small: touch ? dpr : undefined, hint: touch || finder.open || !playing || !use || !use.hint || !menu.hidden || busyPanel() ? null : { x: use.x, y: use.y, label: `[E] ${use.label}` },
    chairs: stray, litter: playing ? work.job?.litter : undefined, goal: playing ? street.goal ?? wedding.lights?.next ?? (work.job?.r ? { x: work.job.x, y: work.job.y } : null) : null,
    cars: [HIS_TAXI, ...[...cars.values()].map((c) => {
      const small = twoWheels.get(c.id); if (small) return small;
      const at = carAt(c, now), in_ = playing && taken.has(c.id) ? riders(c.id) : [];
      return { id: c.id, x: at.x, y: at.y, a: at.a, color: c.color, names: c.id === CHASER ? (playing && onDuty(at) ? OFFICER_NAME : '') : in_.map((p) => p.name).join(', '), mine: c.id === me.car, steer: c.id === me.car && me.carSeat === 0 ? wheelAt : undefined, talking: in_.some((p) => p.talking), ...(wear.has(c.id) && { dents: wear.get(c.id)!.d, broken: broken(wear.get(c.id)!) }), lights: isTraffic(c.id) || in_.some((p) => (p.id === myId ? me.carSeat : p.carSeat) === 0), siren: in_.some((p) => p.siren) || (c.id === CHASER && Math.abs(c.v) > 0.5) };
    }), ...(playing ? street.cars(now) : [])],
  });
  view = renderer.view; if (playing && picture === renderer) { friends.koleda.paint(ctx, dpr, now); { const k = TILE * renderer.scale; wedding.paint(ctx, (x, h, y) => [(x - view[0]) * k, (y - h * 0.9 - view[1]) * k], k); } street.paint(ctx, dpr, now, (x, _, y) => { const k = (TILE * renderer.scale) / dpr; return [(x - view[0]) * k, (y - view[1]) * k]; }, street.lights ?? wedding.lights); friends.football.paint(ctx, dpr); firms.paint(ctx, (x, h, y) => { const k = (TILE * renderer.scale) / dpr; return [(x - view[0]) * k, (y - h * 0.9 - view[1]) * k]; }, dpr); { const k = TILE * renderer.scale; council.paint(ctx, (x, y) => [(x - view[0]) * k, (y - view[1]) * k], k, dpr); } }
  if (snapping) { snapping = false; develop(picture === renderer); }
}

/** Who sits on which moped in this picture. */
const astride = new Map<number, Body[]>();
/** On the ground after a fall, and up again. */
function tumble(id: string, now: number): Act | undefined { const at = fell.get(id); if (at === undefined) return; const t = (now - at) / FALL.down; if (t >= 1) { fell.delete(id); return; } return { k: 'fall', t: Math.max(0.12, t), side: 0 }; }

/** Whoever sleeps close by snores; two of them at most, or nobody hears the others. */
const snored = new Map<string, number>();
function snores(now: number) {
  if (now < (snored.get('') ?? 0)) return; snored.set('', now + 400);
  const near = [...others.values()].filter((p) => p.asleep && Math.hypot(p.body.x - me.x, p.body.y - me.y) < 7).sort((a, b) => Math.hypot(a.body.x - me.x, a.body.y - me.y) - Math.hypot(b.body.x - me.x, b.body.y - me.y)).slice(0, 2);
  for (const p of near) { if (now < (snored.get(p.id) ?? 0)) continue; snored.set(p.id, now + 3600 + (hash(p.id) % 1200)); const [l, side] = from(p.body.x, p.body.y, 7); sound.effect('snore', fx.snore, l * 0.22 * (ambient.volume > 0 ? 1 : 0), side); }
}

let placeTimer = 0;
function showPlace(name: string, sub: string) {
  placeName = name;
  const el = $('#place');
  el.querySelector('b')!.textContent = name;
  el.querySelector('span')!.textContent = sub === name ? '' : sub;
  el.classList.add('show');
  clearTimeout(placeTimer);
  placeTimer = window.setTimeout(() => el.classList.remove('show'), 2600);
}

/** Forgotten tabs disconnect, so they do not keep the server running for nothing. */
function nap() {
  if (!$('#blocker').hidden) return;
  const idle = Date.now() - lastInput;
  if (idle < (me.table !== null ? 120 : friends.patient ? 50 : 20) * 60_000) return;
  leaveLocally();
  net.stop(true);
  block('Задрема', 'Подолго време ништо не се случи, па столчето го зеде друг.', 'Разбуди се');
}
document.addEventListener('visibilitychange', () => { hiddenAt = document.hidden ? Date.now() : 0; });
// Talking, or listening to somebody, counts as being here
setInterval(() => {
  const now = performance.now();
  if (playing && [...others.values()].some((p) => p.mic && (p.id === myId ? me.mic && sound.talking('me', now) : loudness(me, p) > 0.1 && sound.talking(p.id, now)))) lastInput = Date.now();
}, 1000);
setInterval(() => { if (playing && hiddenAt) nap(); }, 30_000); // frames stop in a hidden tab

function leaveLocally() {
  lost = true;
  mobile.drop();
  board.close();
  radio.stop(); carRadio.stop();
  stations.hidden = true;
  dropMic();
  Object.assign(me, { table: null, seat: null, mic: false, drink: null, food: null, laptop: false, bank: false, car: null, carSeat: null });
  kiosk = false; pub.reset(); agenda.reset(); me.sings = me.tunes = undefined; friends.reset(); mountain.reset(); finder.offer(false); evening.reset(); wedding.reset(); crews.reset(); shoot.reset(); trade.reset(); ajvar.reset();
  bankUse = null; $('#s-bank').hidden = true;
  dogNear = false; $('#s-yell').hidden = $('#s-siren').hidden = true; jailed = 0; shut.delete(JAIL); law.reset(); street.reset(); homes.reset(); meals.reset();
  menu.hidden = true;
  if (jammed(world, me.x, me.y)) Object.assign(me, SPAWN);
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
  await guided(); // not on top of the guide to the home screen
  try { (await navigator.mediaDevices.getUserMedia({ audio: true })).getTracks().forEach((t) => t.stop()); } catch { /* asked again, with an explanation, on entering */ }
})();
setInterval(updateNight, 60_000);

window.addEventListener('pagehide', () => { if (playing && !updater.leaving) net.stop(true); });
window.addEventListener('pageshow', (e) => { if (e.persisted && playing) { leaveLocally(); net.start(); } });

/* ---------- join screen ---------- */

const nameInput = $<HTMLInputElement>('#name');
nameInput.value = nameInput.value || me.name;
$<HTMLButtonElement>('#enter').disabled = false;
/** The start page: a guest first, an account for whoever wants to keep things. */
const account: AccountBox = new AccountBox({
  me: () => ({ name: cleanText(playing ? me.name : nameInput.value, MAX_NAME), look: me.look }), before: () => { stopWalking(); held.clear(); },
  done: ({ fresh, name, look }) => {
    if (playing) { if (fresh) { try { sessionStorage.setItem('prolet-said', 'Профилот е твој. Кога ќе излезеш, заспиваш тука.'); } catch { /* fine */ } if (updater.go(`account ${Date.now()}`)) return; } return location.reload(); }
    if (look && !fresh) { me.look = cleanLook(look); bodyPicked = true; } if (name) nameInput.value = me.name = name; save(); drawPreview(); nameInput.focus();
  },
  left: () => location.reload(),
}, () => drawProfile());
function drawProfile() {
  const mine = !!mySession(), enter = $('#enter'), link = $('#profile'); enter.textContent = mine ? 'Влези' : 'Влези како гостин'; if (mine) enter.append(tick());
  link.hidden = !mine && !account.ready; link.textContent = mine ? 'Твојот профил' : 'Имаш профил или сакаш да го зачуваш напредокот?';
}
$('#profile').addEventListener('click', () => account.show()); agree($('#agree'));
drawProfile();

const LABELS = ['Тен', 'Коса', 'Боја на коса', 'Маица', 'Панталони', 'Брада', 'Очила', 'Тело'];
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
  row.append(button('<', -1, 'Претходно'), text, button('>', 1, 'Следно'));
  $('#looks').append(row);
  return () => { row.hidden = (i === 5 && isGirl(me.look)) || isPress(lookFor(nameInput.value, me.look)); text.textContent = i === 7 ? BODIES[me.look[7]] : i === 1 ? HAIR_STYLES[me.look[1]] : i > 4 ? `${label}: ${me.look[i] ? 'да' : 'не'}` : label; };
});
let turn = 0;
function drawPreview() {
  const c = $<HTMLCanvasElement>('#preview').getContext('2d')!, walking = turn % 64 > 23;
  c.fillStyle = '#6f9550'; c.fillRect(0, 0, 56, 64); c.fillStyle = '#5f8543'; c.fillRect(0, 50, 56, 14);
  c.fillStyle = 'rgba(18,14,34,.25)'; c.fillRect(19, 55, 18, 4);
  const special = isPress(lookFor(nameInput.value, me.look)); $('#random').hidden = special; // one look only
  c.drawImage(person({ look: special ? lookFor(nameInput.value, me.look) : me.look }, walking ? 'walk' : 'idle', walking ? Math.floor((turn % 64 - 24) / 5) % 8 : 0, walking ? turn % 8 : Math.floor(turn / 6) % 4), 4, 1);
  for (const r of rows) r();
}
drawPreview();
setInterval(() => { if (!playing && !document.hidden) { turn++; drawPreview(); } }, 95);
$('#random').addEventListener('click', () => { me.look = randomLook(); byName = null; bodyFromName(); drawPreview(); });

/** The look from before the name changed the body, to go back to when it is typed on (Bojana, then Bojanko). */
let byName: Look | null = null;
function bodyFromName(typed = false) {
  if (bodyPicked) return drawPreview();
  const want = girlName(nameInput.value) ? 1 : 0, now = isGirl(me.look) ? 1 : me.look[7];
  if (want === now || (!want && !typed)) return drawPreview();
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
  void wide();
  enter();
});

/** Coming back by itself, the radio waits for the page: a stream has no end, and the browser would show the page as loading for ever. */
function hum() { if (before && document.readyState !== 'complete') window.addEventListener('load', hum, { once: true }); else if (music) radio.play(tuned.s); }
function enter() {
  if (!navigator.webdriver) solid?.behind(0); // looking at Prolet
  sound.unlock();
  hum();
  playing = true; document.body.classList.add('in-town');
  $('#join').hidden = true;
  $('#hud').hidden = false;
  drawHotbar();
  info(touch ? `Со ${swapped ? 'десниот' : 'левиот'} палец одиш, со другиот гледаш наоколу. Зеленото копче покажува што можеш да направиш тука. Допри некого за да направите нешто заедно. Сѐ друго е во телефонот: повици, мапа, работа, торба${APP ? '' : ', радио'} и поставки.` : 'Одиш со WASD, гледаш наоколу со влечење на глувчето. E: седни, разговарај, користи. K: зборувај. Enter: напиши порака. P: телефон, со мапа, работа, поставки и сите копчиња.');
  if (sorry) setTimeout(() => toast(sorry), 3500); // after what the microphone has to say
  if (!before) tally.add('visits', 1);
  net.start();
  void defaultMic(); if (!wantMic && !(APP && !mySession())) nudge.show(performance.now());
}

showStats($('#stats'), tally, () => !playing);

/** The same spot in a town that may have changed since: the nearest free one, and the chair only if it still stands there. */
function backTo(was: { x: number; y: number; table: number | null; seat: number | null; car?: number | null }) {
  if (was.table !== null) {
    if ((was.seat ?? 0) >= AWAY) return { table: was.table, seat: was.seat }; // on a chair somebody brought: the server knows if it is still there
    let best: { table: number; seat: number } | null = null, near = 1.2;
    for (const t of world.tables) t.seats.forEach((s, seat) => { const d = Math.hypot(s.x - was.x, s.y - was.y); if (d < near) { near = d; best = { table: t.id, seat }; } });
    if (best) return best;
  }
  if (was.car != null) return {};
  for (let r = 0; r < 12; r += 0.5) for (let a = 0; a < 16; a++) { const x = was.x + Math.cos(a * 0.3927) * r, y = was.y + Math.sin(a * 0.3927) * r; if (!(r ? blocked : jammed)(world, x, y)) return { x, y, table: null, seat: null }; }
  return { ...SPAWN, table: null, seat: null };
}
// Back after a new version: same place, same chair, no questions
const before = resume();
if (!before) try { $('#mic-note').textContent = sessionStorage.getItem('prolet-said') ?? ''; sessionStorage.removeItem('prolet-said'); } catch { /* fine */ }
if (before?.name) { me.name = cleanText(before.name, MAX_NAME); if (before.look) me.look = cleanLook(before.look); }
if (before && me.name) {
  const { map: _map, wantMic: want, name: _name, look: _look, carAt, ...was } = before;
  lost = false; Object.assign(me, was, backTo(was));
  const c = was.car != null ? cars.get(was.car) : undefined;
  if (c && carAt) Object.assign(c, { x: carAt[0], y: carAt[1], a: carAt[2] });
  wantMic = want;
  enter();
  { let said = ''; try { said = sessionStorage.getItem('prolet-said') ?? ''; sessionStorage.removeItem('prolet-said'); } catch { /* fine */ } toast(said || 'Новата верзија е тука'); }
  // The browser may keep the sound off until the first tap or key
  const wake = () => { sound.unlock(); if (music) radio.play(tuned.s); };
  for (const ev of ['pointerdown', 'keydown'] as const) window.addEventListener(ev, wake, { once: true, capture: true });
}

void document.fonts.load('600 20px "Rubik Variable"', 'AБ').catch(() => {});
requestAnimationFrame(frame);
if (wantSolid && limit(fallen?.n ?? 0) === 'map') flat('3D-приказот е претежок за овој телефон, затоа еве ја мапата. „Поглед“ во телефонот пробува повторно.');
if (wantSolid) void loadSolid(); else $('#loading').hidden = true;
if (import.meta.env.DEV) Object.assign(window, { town: { me, world, others, cars, dog, mountain, view: () => solid, night: (n: number) => { night = n; } } });
