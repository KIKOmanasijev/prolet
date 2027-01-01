/** The town from behind your own shoulder. */
import { GUITAR } from '../../shared/bag.js';
import { drawBursts } from '../bursts.js';
import { HIGH } from '../fireworks.js';
import { held } from './carry.js';
import * as THREE from 'three';
import { inHub } from '../../shared/greenhub.js';
import { inGym } from '../../shared/gym.js';
import { inHome } from '../../shared/homes.js';
import { inStation, out as stationAt, walled } from '../../shared/station.js';
import { SOUTH_LAMPS } from '../../shared/south.js';
import { BAR, H, idx, inMap, OX, OY, T, W, type World } from '../../shared/world.js';
import type { Ctx } from '../canvas.js';
import { bubble, label, nameTag } from '../labels.js';
import type { Actor, Scene } from '../render.js';
import { arrive, breath, go, loadStamps, modest, picture, prepared, setPrepare, sparing } from './assets.js';
import { beat, CLEAR, gpuName, isSoft, judge, LAPTOP, LEVELS, LOOKS, Pacer, sharpen, starts, strongPhone, typical, type Level, type Quality, type Wish } from './quality.js';
import { Far } from './far.js';
import { CEILING, makeBar } from './bar.js';
import { HUB_LAMPS } from './greenhub-inside.js';
import { LAMPS } from './gym.js';
import { HOME_LAMPS } from './homes.js';
import { Cars3D } from './cars.js';
import { Oil } from './oil.js';
import { Litter3D } from './litter.js';
import { Crowd } from './crowd.js';
import { paintBruise } from './bruise.js';
import { isPig } from '../../shared/look.js';
import { Dog3D } from './dog.js';
import { Pig3D, pigReady } from './pig.js';
import { laying, makeGround } from './ground.js';
import type { Walls } from './contact.js';
import { Boom } from './boom.js';
import { Drawn } from './drawn.js';
import { heightAt, rise } from '../../shared/heights.js';
import { flat, LAND, LANDED } from './land.js';
import { inHut, PARKED, PX, PY, snowfall, up as aloft } from '../../shared/ponikva.js';
import type { Mountain } from './ponikva.js';
const LEFT = PARKED.map(([x, y, a, color], i) => ({ id: 101_000 + i, x: x + PX, y: y + PY, a, v: 0, color, names: '', mine: false, talking: false, lights: false }));
import { AIR, Rain, wets } from './air.js';
import { Touch } from './touch.js';
import { stuck } from '../../shared/solid.js';
import { weather } from '../../shared/weather.js';
import { makeNature, wind } from './nature.js';
import { dressed, lightBodies, Person } from './people.js';
import { Smoker } from './smoker.js';
import { SirenLight } from './siren.js';
import { Shells, SPARKLING } from './fireworks.js';
import { onSquare } from '../../shared/newyear.js';
import { makePark } from './park.js';
import { Shade } from './shade.js';
import { makeStation } from './station.js';
import { drops, makeStreet } from './street.js';
import { South } from './south.js';
import { Behind, light, through, type Skyline } from './behind.js';
import { HOUSES, makeTown, type Change, type Lit, type Reach } from './town.js';
import { SHOWN } from '../../shared/cars.js';
import { isMoped } from '../../shared/moped.js';
/** The cars in the yard of Autowelt: only to look at. */
const FOR_SALE = SHOWN.map((c) => ({ ...c, names: '', mine: false, talking: false, lights: false }));
import { drink as poured, table as things } from './things.js';
import { food } from './food.js';
import { DISH } from '../../shared/food.js';
/** A drink or a dish, by its number on the tray. */
const drink = (what: number) => (what >= DISH ? food(what - DISH, 3) : poured(what));
import { cells, lampsFor, LIT, SUNMAP, Meter, sorted } from './tune.js';
import { lean, SIGHT, tend, undone } from './lean.js';
import { shedAll, slim, slimming } from './slim.js';
import { Still, middle } from './still.js';
import { FarSun } from './farsun.js';
import { DriveCam, LEVEL, PHONE, REAR } from '../../shared/drivecam.js';
import { Guides } from './guides.js';
import { mirrorLight } from './lookingglass.js';
import { Lens } from './lens.js';
import { MIRRORED, Probe } from './probe.js';

type Ride = NonNullable<Scene['cars']>[number];

const STOOL = 0.27;

/** Thrown when there is no real graphics card: the map is far nicer then. */
export class NoCard extends Error { name = 'NoCard'; }

/** What the picture was drawn with last time, so that it starts like that again; gets lower or higher from there. */
function sharpness(now?: number) { try { if (now !== undefined) { localStorage.setItem('prolet-sharp', now.toFixed(2)); return now; } const k = Number(localStorage.getItem('prolet-sharp')); return k >= 0.35 && k <= 1 ? k : 0.6; } catch { return 0.6; } }

export class View3D {
  barriers!: Walls; private boom: Boom; private drawn = new Drawn(() => [...this.lasting.filter((o) => o !== this.trees_), ...(this.south?.close ?? []), ...(this.mountain ? [this.mountain.still] : [])]); private trees_: THREE.Object3D | null = null;
  yaw = 0; pitch = 0.2; /** metres behind the player */ dist = 3.6; /** looking through a camera: how many times closer everything is; 0: not */ lens = 0;
  /** on television, looking from the side of the pitch; see football-tv.ts */ tv: import('../football-tv.js').Shot | null = null;
  /** Through your own eyes. */ first = false; /** how far the zoom is pulled out: 1 is all the way in */ private reach = 3.6;
  private renderer: THREE.WebGLRenderer; private scene = new THREE.Scene(); private camera = new THREE.PerspectiveCamera(58, 1, 0.08, 12_000);
  private solar = new THREE.Vector3(.46, .78, .43).normalize();
  private sun = new THREE.DirectionalLight('#fff1dc', 4.2); private fill = new THREE.HemisphereLight('#cfe0f2', '#6b6a52', 0.35);
  private doors: Awaited<ReturnType<typeof makeBar>>['tick'] = () => {};
  private lamps: THREE.PointLight[] = []; private outdoor: THREE.Vector3[] = []; private indoor: THREE.Vector3[] = [];
  private lit: Lit[] = []; private sky!: THREE.ShaderMaterial; private env: THREE.PMREMGenerator; private envNight = -1; private envScene = new THREE.Scene(); private envMap: THREE.WebGLRenderTarget | null = null;
  private people = new Map<string, Person | Pig3D>(); private was = new Map<string, Person | Pig3D>(); private dog: Dog3D | null = null; private grow: (x: number, z: number) => void = () => {}; private flow: (t: number) => void = () => {};
  private cars = new Cars3D(); private oil = new Oil(); private litter = new Litter3D(); private crowd = new Crowd(); private rope = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: '#7a2a1c', roughness: 0.7 }));
  private onTables = new THREE.Group(); private placed = new Map<string, THREE.Object3D>();
  private south: South | null = null; private bottom: THREE.Object3D | null = null; private near = 3.6; private eye = new THREE.Vector3(); private look = new THREE.Vector3(); private fresh = true; private last = 0; private inside = 0;
  private pacer = new Pacer(); private get quality() { return this.pacer.quality; } private slow = 0; private took: number[] = []; private get frames() { return this.took.length; } private set frames(_: number) { this.took.length = 0; } private bad = 0; private count = 0;
  /** the browser took the graphics card away */ lost = false; private losses = 0;
  /** Runs when that happens. */ onLost = () => {};
  /** Phones: the card is back, but empty, and the page has kept nothing to fill it with. */ onGone = () => {};
  /** Runs when it is too slow even with everything turned down. */ onStruggle = () => {};
  private station!: THREE.Object3D; private gates: (dt: number) => void = () => {}; private smoke!: THREE.Points; private smoker = new Smoker(); private siren = new SirenLight(); private shells = new Shells(); private shade = new Shade(); private touch!: Touch; private rain!: Rain; private grey = 0; private envGrey = 0; private trees: (x: number, z: number, fx: number, fz: number, wide: number, sky?: Skyline) => void = () => {}; private indoors: THREE.Object3D[] = []; private meter: Meter; private cable = new THREE.Vector3();

  private lasting: THREE.Object3D[] = []; private farsun: FarSun | null = null; private still: Still | null = null; private eyes: Lens | null = null; private probe: Probe | null = null; private dark = 0;
  private q: Quality;
  private constructor(private world: World, private canvas: HTMLCanvasElement, private phone: boolean, anyway: boolean, wish: Wish = 'auto', found?: Level) {
    const touch = phone;
    // Which card it is decides how the canvas is made, so a small one asks first
    const ask = document.createElement('canvas').getContext('webgl2'), first = ask ? gpuName(ask) : ''; ask?.getExtension('WEBGL_lose_context')?.loseContext(); const fine = !judge(first, navigator.hardwareConcurrency || 8, (navigator as { deviceMemory?: number }).deviceMemory ?? 8, touch).quick;
    const cores = navigator.hardwareConcurrency || 8, room = (navigator as { deviceMemory?: number }).deviceMemory ?? 8, strong = touch && strongPhone(first, room, Math.min(screen.width, screen.height), window.devicePixelRatio || 1), level = wish !== 'auto' ? wish : found ?? starts(judge(first, cores, room, touch), first, cores, room, touch, strong);
    const gl = canvas.getContext('webgl2', { antialias: !fine && (level !== 'light' || strong), alpha: false, depth: true, stencil: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('no WebGL 2');
    const gpu = gpuName(gl), mem = (navigator as { deviceMemory?: number }).deviceMemory ?? 8;
    if (isSoft(gpu) && !anyway) throw new NoCard(gpu);
    this.boom = new Boom(world); this.q = judge(gpu, navigator.hardwareConcurrency || 8, mem, touch); this.born = this.level = level; this.auto = wish === 'auto'; if (strong) sharpen(this.q); this.strong = strong; this.pacer = phone ? new Pacer(strong ? 0.8 : 0.7, 1, true) : this.q.quick ? new Pacer() : new Pacer(0.35, sharpness()); if (level === 'light') { this.q.shadow = 0; this.q.lamps = Math.min(2, this.q.lamps); }
    this.renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: true });
    modest(this.q.quick, strong, this.renderer.capabilities.getMaxAnisotropy()); sparing(phone); slimming(phone);
    lightBodies(level === 'light'); this.cars.quick = this.q.quick;
    this.renderer.debug.checkShaderErrors = import.meta.env.DEV; // asking whether a program is fine makes the browser wait for it
    canvas.addEventListener('webglcontextlost', () => { this.lost = true; this.losses++; this.onLost(); });
    canvas.addEventListener('webglcontextrestored', () => { if (phone) return this.onGone(); if (this.losses > 3) return; this.envNight = -1; this.envMap = null; this.env = new THREE.PMREMGenerator(this.renderer); this.cars.reset(); this.farsun?.again(); this.still?.lost(); this.meter = new Meter(gl); this.probe?.again(this.env); this.lost = false; });
    this.renderer.toneMapping = THREE.CustomToneMapping; /* air.ts */ this.renderer.toneMappingExposure = 0.78;
    this.renderer.shadowMap.enabled = this.q.shadow > 0; this.renderer.shadowMap.type = THREE.PCFShadowMap; this.renderer.shadowMap.autoUpdate = false;
    const hdr = fine && !!gl.getExtension('EXT_color_buffer_float') && (gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES) as Int32Array).includes(4);
    mirrorLight(hdr);
    this.env = new THREE.PMREMGenerator(this.renderer); this.meter = new Meter(gl); if (fine) { this.farsun = new FarSun(this.renderer); this.farsun.follow(this.sun, this.solar); this.eyes = new Lens(this.renderer, this.farsun.map, hdr); this.eyes.haze.sun.value.copy(this.solar); this.probe = new Probe(this.renderer, this.env, this.scene, this.cars.root, hdr); }
  }

  /** The whole town is built before the first frame, with stamps for pictures; people, furniture and sharp pictures follow. night: 0 to 1. anyway: also without a graphics card. */
  static async create(world: World, canvas: HTMLCanvasElement, o: { touch: boolean; night: number; anyway: boolean; wish?: Wish; /** where it ended up last time */ found?: Level; /** where the player is: what is far from there comes later */ at?: { x: number; y: number } }, progress: (p: number) => void = () => {}) {
    const v = new View3D(world, canvas, o.touch, o.anyway, o.wish, o.found), s = v.scene, quick = v.q.quick, steps = 8; let done = 0;
    const count = async <R>(p: Promise<R>) => { const r = await p; progress((++done / steps) * 0.6); await breath(); return r; };
    setPrepare(async (x) => { sorted(x);
      const r = v.renderer, previous = r.getRenderTarget();
      // compileAsync selects the variants synchronously, then waits on the driver.
      if (v.eyes?.hdr) r.setRenderTarget(v.eyes.town);
      let made: Promise<unknown>; try { made = r.compileAsync(x, v.camera, s); } finally { if (v.eyes?.hdr) r.setRenderTarget(previous); } await made; if (v.count < 4) return; // nobody plays yet: the faster the better
      // Its pictures go over one by one, each in a moment of its own
      const maps = new Set<THREE.Texture>(); x.traverse((o) => { for (const m of [(o as THREE.Mesh).material ?? []].flat()) for (const t of Object.values(m)) if ((t as THREE.Texture | null)?.isTexture && (t as THREE.Texture).version > 0 && !(r.properties.get(t) as { __webglTexture?: unknown }).__webglTexture) maps.add(t as THREE.Texture); });
      for (const t of maps) { await Promise.race([new Promise(requestAnimationFrame), new Promise((ok) => setTimeout(ok, 120))]); r.initTexture(t); } });
    const laid = laying(quick), sky = picture('sky.webp').catch(() => { const c = document.createElement('canvas'); c.width = c.height = 4; const g = c.getContext('2d')!; g.fillStyle = '#9db8d2'; g.fillRect(0, 0, 4, 4); return new THREE.CanvasTexture(c) as THREE.Texture; });
    await count(loadStamps());
    const { group: town, rest } = await count(makeTown(v.lit, quick, o.at)), bar = await count(makeBar(world, v.lit)), ground = await count(makeGround(quick, laid)), street = await count(makeStreet(world, v.lit, quick)), station = makeStation(v.lit), park = await count(makePark(world, v.lit)), nature = await count(makeNature(world, quick, ground.bed, ground.grass)), picture_ = await count(sky);
    v.barriers = ground.barriers;
    v.bottom = ground.group; v.south = new South(quick, v.lit, ground.paint); s.add(v.south.group);
    v.flow = ground.tick; v.grow = nature.grow; v.trees = nature.look; cells(town); cells(street.group); cells(ground.group, 180); for (const o of [ground.group, town, bar.group, station.group, park, street.group, nature.group, v.south.group]) slim(o); v.indoors = bar.group.children.filter((o) => (o as THREE.Group).isGroup); v.outdoor = street.lamps; v.indoor = [...bar.lamps, ...station.lamps, ...LAMPS, ...HUB_LAMPS, ...HOME_LAMPS]; v.station = station.group; v.lasting = [town, street.group, bar.group, station.group, park, nature.group]; v.trees_ = nature.group; v.gates = station.tick; v.doors = bar.tick;
    s.add(ground.group, town, bar.group, station.group, park, street.group, nature.group, v.onTables, v.cars.root, v.oil.mesh, v.litter.root, v.crowd.root, v.rope); v.rope.frustumCulled = false; v.rope.castShadow = true; v.rope.visible = false;
    // Feed the lamp heads into the existing nearest-light pool. A pole's
    // decorative bulb alone cannot light the street or a passing car.
    for (const [x,z,turn,arms] of SOUTH_LAMPS) {
      for (let i=0;i<arms;i++) {
        const a=turn+i*2*Math.PI/arms, reach=arms>2 ? 1.55 : 2.15;
        v.outdoor.push(new THREE.Vector3(OX+x+reach*Math.cos(a), arms>2?11.15:8.25, OY+z+reach*Math.sin(a)));
      }
    }
    v.unseen = new Behind(world.tiles); v.still = new Still(v.renderer, v.sun, [ground.group, town, bar.group, station.group, park, street.group, nature.group, v.south.group]);
    if (v.farsun) { for (const o of v.lasting) if (o !== nature.group) FarSun.cast(o); nature.wide(); Probe.show(ground.group); }
    v.valley = [ground.group, town, bar.group, station.group, park, street.group, nature.group, v.south.group, v.oil.mesh, v.litter.root];
    // Sky: the photo by day, stars by night
    picture_.wrapS = THREE.RepeatWrapping;
    v.sky = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { map: { value: picture_ }, night: { value: 0 }, solar: { value: v.solar }, turn: { value: 609 / 1024 - Math.atan2(.43, .46) / (2 * Math.PI) }, boost: { value: 1 }, grey: { value: 0 }, below: { value: 0 }, floor_: { value: new THREE.Vector3(0.25, 0.235, 0.2) } },
      vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
      fragmentShader: `varying vec3 d; uniform sampler2D map; uniform float night, turn, boost, grey, below; uniform vec3 floor_, solar; float h(vec3 p){ return fract(sin(dot(p, vec3(12.9, 78.2, 37.7))) * 43758.5); }
        void main(){ vec3 n = normalize(d); float up = max(n.y, .004);
          // The scan's brightest texel is at (609,119). Warp elevation around it,
          // holding both zenith and horizon still as the sun sets.
          float angle = asin(min(up, 1.)), altitude = asin(solar.y);
          float latitude = angle < altitude ? .838 * angle / altitude : .838 + .733 * (angle-altitude)/(1.571-altitude);
          vec2 u = vec2(atan(n.z, n.x) / 6.28318 + turn, .5 + latitude / 3.14159);
          vec3 day = textureGrad(map, u, vec2(.0006, 0.), vec2(0., .0006)).rgb; day = day / max(vec3(.08), 1. - day);
          float dusk = 4. * night * (1. - night), toward = max(0., dot(n, solar));
          day *= mix(vec3(1.), vec3(.67,.49,.45), dusk); day = mix(vec3(.62, .74, .86), day, smoothstep(.0, .22, n.y)); day = mix(day, vec3(.5, .54, .58) * (.75 + .35 * max(n.y, 0.)), grey * .9); day += (1. - grey) * vec3(1.,.52,.23) * dusk * exp(-5. * up) * (.32 + toward);
          day += (1. - grey) * vec3(1.,.84,.62) * (.003 / (1.003 - toward) + 8. * smoothstep(.99996, .999995, toward));
          day = mix(day, floor_ * (1. - .35 * grey), below * (1. - smoothstep(-.1, .0, n.y)));
          vec3 dark = mix(vec3(.030, .040, .075), vec3(.006, .010, .028), smoothstep(0., .6, n.y)); // Keep each star inside its sky cell with a soft, pixel-sized profile.
          vec3 star = n*210., g = floor(star), offset = fract(star)-.5;
          float st = step(.995, h(g)) * smoothstep(.05, .3, n.y);
          st *= 1. - smoothstep(.012,.18,dot(offset,offset));
          dark += st * vec3(.64, .72, .9) * (.3 + .7 * h(g + 3.));
          gl_FragColor = vec4(mix(day, dark, night) * boost, 1.); 
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(900, 40, 24), v.sky); dome.frustumCulled = false; dome.renderOrder = 50; /* only where nothing else is */ s.add(dome);
    v.envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 20), v.sky));
    s.fog = new THREE.FogExp2('#b9cbdb', 0.00165);
    v.sun.castShadow = v.q.shadow > 0; v.sun.shadow.mapSize.setScalar(v.q.shadow || 16); const c = v.sun.shadow.camera, r = quick ? 18 : 27; c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = 130;
    // Scale the depth offset with the world footprint of a shadow texel.
    // Keep the moving car's 6 cm normal offset even on the finer map.
    const texel = 2*r/(v.q.shadow || 1024);
    v.sun.shadow.bias = -Math.min(.052,1.7*texel)/(c.far-c.near);
    v.sun.shadow.normalBias = Math.max(.06,1.8*texel); /* less, and a car that drives has dots of its own shadow crawling over its doors */ v.sun.shadow.radius = 2.5;
    s.add(v.sun, v.sun.target, v.fill);
    wets(ground.group); wets(street.group); v.touch = new Touch(world, quick ? 160 : 420); v.rain = new Rain(quick ? 700 : 1800); v.rain.mesh.visible = true; s.add(v.touch.mesh, v.rain.mesh);
    for (let i = 0; i < v.q.lamps; i++) { const l = new THREE.PointLight('#ffcf9c', 0, 13, 1.7); v.lamps.push(l); s.add(l); }
    v.sun.shadow.matrix = SUNMAP.value; s.onBeforeRender = (_r, _s, eye) => { through(eye === v.camera && !v.aloft); lampsFor(eye, v.lamps); v.shines(eye); }; light(v.sun);
    if (v.probe) { for (const o of [v.sun, v.fill, ...v.lamps, dome]) o.layers.enable(MIRRORED); v.probe.still(town, street.group, bar.group, station.group, ground.group, park); }
    // Smoke over the ashtrays
    const n = 9 * world.tables.filter((t) => t.smoke).length, g = new THREE.BufferGeometry(), at = new Float32Array(n * 3), id = new Float32Array(n * 2); world.tables.filter((t) => t.smoke).forEach((t, i) => { for (let k = 0; k < 9; k++) { at.set([t.x + t.w / 2 + 0.16, 0.8, t.y + 0.56], (i * 9 + k) * 3); id.set([k / 9 + i * 0.13, t.id], (i * 9 + k) * 2); } });
    g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setAttribute('seed', new THREE.BufferAttribute(id, 2));
    v.smoke = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { land: LAND, time: { value: 0 }, busy: { value: new Float32Array(32) } }, vertexShader: LANDED + 'attribute vec2 seed; uniform float time; uniform float busy[32]; varying float a; void main(){ float t = fract(time * .22 + seed.x); vec3 p = position + vec3(sin(t * 7. + seed.y + time * .4) * .09 * t, t * 1.1, cos(t * 5. + seed.y) * .07 * t); a = (1. - t) * smoothstep(0., .1, t) * .16 * busy[int(seed.y + .5)]; vec4 v = modelMatrix * vec4(p, 1.); v.y += landHeight(position.xz); v = viewMatrix * v; gl_PointSize = (30. + 260. * t) / -v.z; gl_Position = projectionMatrix * v; }', fragmentShader: 'varying float a; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(.82), a * smoothstep(1., 0., d)); }' })); v.smoke.frustumCulled = false; v.valley.push(v.smoke); s.add(v.smoke, v.smoker.root, v.siren.root, v.shells.lights);
    s.traverse((o) => { if (!(o as THREE.Bone).isBone && !(o as THREE.Light).isLight && o !== v.onTables) { o.updateMatrix(); } });
    // The graphics card gets its programs ready beside the page
    v.surround(o.night); v.size(canvas.clientWidth || 800, canvas.clientHeight || 600);
    const stand = v.standIn();
    // Piece by piece, with a breath after each: a phone that is turned meanwhile answers, and the bar goes on
    const parts = s.children.filter((o) => !(o as THREE.Light).isLight && o !== v.sun.target && o.visible), late = performance.now() + 45_000; let k = 0;
    for (const o of parts) { await Promise.race([prepared(o), new Promise((ok) => setTimeout(ok, Math.max(0, late - performance.now())))]); progress(0.6 + (0.25 * ++k) / parts.length); await breath(); }
    // Drawn in small lots, and one dot is read back after each: only that waits for the graphics, else all of it piles up and blocks the page for seconds
    const seen = parts.flatMap((o) => (o.children.length > 12 ? o.children.filter((c) => c.visible) : [])), lots: THREE.Object3D[][] = [], gl = v.renderer.getContext(), dot = new Uint8Array(4);
    for (const o of parts) { const own = o.children.length > 12 ? o.children.filter((c) => c.visible) : []; if (!own.length) lots.push([o]); for (let i = 0, batch = quick ? 12 : 24; i < own.length; i += batch) lots.push([o, ...own.slice(i, i + batch)]); }
    try {
      for (const o of [...parts, ...seen]) o.visible = false; k = 0;
      for (const lot of lots) {
        for (const o of lot) o.visible = true;
        v.renderer.shadowMap.needsUpdate = true; v.shoot(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot);
        for (const o of lot) o.visible = false; progress(0.85 + (0.14 * ++k) / lots.length); await breath();
      }
    } finally { for (const o of [...parts, ...seen]) o.visible = true; s.remove(stand); }
    // Houses are seen from furthest, what stands in the streets from much nearer
    v.far.add(town, 1); v.far.add(nature.group, 0.75); v.far.add(bar.group, 0.6); for (const o of [street.group, park, station.group]) v.far.add(o, 0.45);
    for (const o of [town, street.group, bar.group, station.group, park, ground.group, nature.group]) v.unseen.add(o); v.south.join(v.unseen);
    if (rest) v.rest_ = rest;
    progress(1);
    if ('__bench' in window) window.__bench = v; // only there when scripts/bench.ts asks for it, to leave things out
    return v;
  }
  /** The centre, square by square: a few milliseconds of every picture, and shown a few at a time. On phones what is far behind goes again. */
  private rest_: ((slow: () => Promise<void>, who: () => Reach) => AsyncGenerator<Change>) | null = null;
  private async further() {
    const rest = this.rest_; this.rest_ = null; if (!rest) return; const picture = () => new Promise<void>((ok) => requestAnimationFrame(() => ok())); let from = performance.now();
    const slow = async () => { this.placing = true; if (performance.now() - from < 5) return; await picture(); from = performance.now(); };
    try {
      for await (const change of rest(slow, () => ({ x: this.look.x, y: this.look.z, reach: this.phone ? Math.min(210, this.shows.far + 60) : Infinity }))) {
        if ('drop' in change) { this.leave(change.drop); await picture(); continue; }
        const g = change.add; this.placing = true; await picture(); slim(cells(g)); if (this.farsun) FarSun.cast(g); g.traverse((o) => o.updateMatrix()); g.updateMatrixWorld(true); this.probe?.still(g); await picture();
        for (const l of this.lit) l.material.emissiveIntensity = l.day + (l.night - l.day) * this.envNight;
        await prepared(g); const all = [...g.children]; for (const o of all) o.visible = false; g.visible = !this.aloft; this.scene.add(g); this.valley.push(g); this.still?.add(g); this.lasting.push(g); this.far.add(g, 1); this.unseen.add(g);
        for (let i = 0; i < all.length; i += 2) { for (const o of all.slice(i, i + 2)) o.visible = true; await picture(); } change.shown(); lean(g); this.farsun?.again(); this.placing = false; from = performance.now();
      }
    } catch (e) { console.warn('houses', e); } finally { this.placing = false; }
  }
  /** Houses far behind: off the graphics card and out of every list. */
  private leave(g: THREE.Group) {
    g.removeFromParent(); this.valley = this.valley.filter((o) => o !== g); this.lasting = this.lasting.filter((o) => o !== g); this.far.drop(g); this.unseen.drop(g); const own = new Set<THREE.Material>();
    g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.geometry.dispose(); const q = m.material as THREE.MeshStandardMaterial; if (!HOUSES.includes(q)) own.add(q); });
    for (const q of own) { (q as THREE.MeshStandardMaterial).map?.dispose(); q.dispose(); } for (let i = this.lit.length; i--;) if (own.has(this.lit[i].material)) this.lit.splice(i, 1);
  }
  /** Somebody tiny in front of the bar, for one picture while the page still loads. Shadows have programs of their own, which cannot be made beside the page: otherwise the game stops when the first person comes along. Its materials stay, and with them the programs. */
  private standIn() {
    const bone = new THREE.Bone(), g = new THREE.PlaneGeometry(0.01, 0.01), n = g.attributes.position.count, dot = new THREE.DataTexture(new Uint8Array(4).fill(255), 1, 1); dot.needsUpdate = true;
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(n * 4), 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(Array.from({ length: n * 4 }, (_, i) => (i % 4 ? 0 : 1)), 4));
    const like = [new THREE.MeshStandardMaterial({ map: dot }), new THREE.MeshStandardMaterial({ map: dot, side: THREE.DoubleSide, alphaTest: 0.35, alphaToCoverage: true })], people = new THREE.Group(); people.add(bone);
    this.sun.target.position.set(OX + 14, 0, OY - 4); this.sun.position.copy(this.sun.target.position).addScaledVector(this.solar, 60); this.camera.position.set(OX + 14, 2, OY - 14); this.camera.lookAt(this.sun.target.position);
    for (const m of like) { const o = new THREE.SkinnedMesh(g, m); o.bind(new THREE.Skeleton([bone])); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; people.add(o); }
    people.position.copy(this.sun.target.position); this.scene.add(people); return people;
  }

  /** Solid enough to stop the camera: 0 free, otherwise how high. */
  private high(x: number, z: number) {
    const tx = Math.floor(x), tz = Math.floor(z); if (!inMap(tx, tz)) return 0;
    const t = this.world.tiles[idx(tx, tz)];
    return t === T.Building ? 30 : t === T.Wall ? CEILING + 0.9 : this.partition.has(idx(tx, tz)) ? CEILING : walled(x, z) ? 30 : 0;
  }
  private _part: Set<number> | null = null;
  private get partition() { return (this._part ??= new Set(this.world.props.filter((p) => p.kind === 'wall').map((p) => idx(Math.floor(p.x), Math.floor(p.y))))); }
  private roofed(x: number, z: number) { return x > BAR.x0 && x < BAR.x1 + 1 && z > BAR.y0 && z < BAR.y1 + 1 || inStation(x, z) || inGym(x, z) || inHub(x, z) || (aloft(x) && inHut(x, z)) || inHome(x, z); }

  /** Пониква is built when somebody goes there, during the ride; the town is out of sight meanwhile. */
  private mountain: Mountain | null = null; private climbing: Promise<void> | null = null; private aloft = false; private valley: THREE.Object3D[] = [];
  climb() {
    return (this.climbing ??= import('./ponikva.js').then(async ({ makeMountain }) => {
      const m = await makeMountain(this.q.quick, this.lit, breath); if (this.farsun) FarSun.cast(m.still); m.group.visible = false; this.scene.add(m.group); this.outdoor.push(...m.lamps); this.indoor.push(...m.warm); m.look(PX, PY + 200, 0, 1, 3); lean(m.still);
      await Promise.race([prepared(m.group), new Promise((ok) => setTimeout(ok, 6000))]); this.mountain = m; this.envNight = -1;
    }).catch((e) => { this.climbing = null; throw e; }));
  }
  private shift(on: boolean) { if (on === this.aloft) { if (on && this.mountain) this.mountain.group.visible = true; return; } this.aloft = on; for (const o of this.valley) o.visible = !on; if (this.mountain) this.mountain.group.visible = on; (this.sky.uniforms.floor_.value as THREE.Vector3).set(...(on ? [0.62, 0.68, 0.76] : [0.25, 0.235, 0.2]) as [number, number, number]); this.envNight = -1; this.fresh = true; if (on && !this.mountain) void this.climb().catch(() => {}); }

  /** Direction on the map for a push on the stick or keys: x to the right, y towards the viewer. */
  steer(dx: number, dy: number): [number, number] { const c = Math.cos(this.yaw), s = Math.sin(this.yaw); return [dx * c + dy * s, -dx * s + dy * c]; }
  turn(dx: number, dy: number) { if (dx || dy) { this.turnedAt = this.last; this.lifted = undefined; } const k = Math.max(1, this.lens); this.yaw -= dx / k; this.pitch = Math.max(this.lens ? -0.9 : this.first ? -1.3 : -0.35, Math.min(this.first ? 1.4 : 1.25, this.pitch + dy / k)); }
  /** Up to the eye with the camera, or down again. */
  peer(on: boolean) { this.lens = on ? 1 : 0; if (on) this.pitch = Math.min(this.pitch, 0.05); else this.turn(0, 0); }
  private angle() { return this.camera.aspect < 1 ? 72 : 58; }
  zoom(by: number) { if (this.lens) { this.lens = Math.max(1, Math.min(6, this.lens / by)); return; } const to = Math.max(1, Math.min(9, this.reach * by)); this.see(to < 1.2, Math.max(1.3, to)); this.reach = to; }
  /** Over the shoulder from this far, or through your own eyes, which is also all the way in. */
  see(first: boolean, dist = this.dist) { this.first = first; this.dist = dist; this.reach = first ? 1 : dist; this.turn(0, 0); }
  /** What the legs do to the picture: 0 to 1 how much wider it gets at speed, and metres it sinks when both feet land. */
  feel = { fast: 0, sink: 0 };
  /** Slowly swings behind somebody who walks. */
  follow(vx: number, vy: number, dt: number) {
    const sp = Math.hypot(vx, vy); if (sp < 0.5 || this.first) return;
    let d = Math.atan2(-vx, -vy) - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    if (Math.abs(d) < 2.3) this.yaw += Math.sin(d) * dt * 0.95 * Math.min(1, sp / 3);
  }
  /** Stays behind a car. a: its heading on the map. */
  chase(a: number, dt: number) { const d = -a - this.yaw; this.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-dt * (this.first ? 9 : 2.6))); }
  /** The same for whoever drives it. free: they look around by themselves right now. */
  drive(a: number, v: number, gas: number, steer: number, free: boolean, dt: number) {
    this.car.step(v, gas, steer, dt); if (free) return; this.chase(a + this.car.lead, dt); if (v > 1.5) this.pitch += ((this.first ? LEVEL.first : LEVEL.behind) - this.pitch) * (1 - Math.exp(-dt * 1.6));
  }
  readonly car = new DriveCam(); private guides = new Guides();
  /** Through the own eyes now. In reverse the camera leaves them: from there nobody sees what is behind the car. */
  private get own() { return this.first && !this.car.on; }
  behind(angle: number) { this.yaw = angle + Math.PI; }

  /** Where something h metres above a spot is on the page, or null when it is behind the camera. */
  spot(x: number, h: number, y: number): [number, number] | null {
    const p = new THREE.Vector3(x, h + heightAt(x, y) + rise(x, y), y).applyMatrix4(this.camera.matrixWorldInverse); if (p.z > -0.2) return null;
    p.applyMatrix4(this.camera.projectionMatrix); return [((p.x + 1) / 2) * innerWidth, ((1 - p.y) / 2) * innerHeight];
  }
  /** The spot on the map under a point of the screen, at the height of a table. */
  pick(px: number, py: number): [number, number] | null {
    // The ground is not flat: from the height of the spot it hits to the next guess
    let up = heightAt(this.look.x, this.look.z), p: THREE.Vector3 | null = null;
    const r = this.canvas.getBoundingClientRect(), ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2((px / r.width) * 2 - 1, 1 - (py / r.height) * 2), this.camera);
    for (let i = 0; i < 4; i++) { p = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.75 - up), new THREE.Vector3()); if (!p) break; up = heightAt(p.x, p.z); }
    return p ? [p.x, p.z] : null;
  }

  /** for measurements */ readonly sight = SIGHT;
  private far = new Far(); private level: Level = 'high'; private auto = true; private tired = 0;
  /** Runs when it goes down a level by itself. */ onLevel: (l: Level) => void = () => {};
  /** Another level, at once: everything here is changed without making new programs. */
  wish(w: Wish, found?: Level) { this.auto = w === 'auto'; this.take(w === 'auto' ? found ?? this.born : w); }
  private born: Level = 'high';
  private take(l: Level) { this.level = l; this.pacer.again(); this.slow = this.frames = this.tired = this.bad = 0; this.sun.shadow.intensity = LOOKS[l].shade ? 1 : 0; this.renderer.shadowMap.needsUpdate = true; this.wide = [0, 0]; }
  /** What is drawn on this level. */
  private get shows() { return this.level === 'high' && this.auto && this.q.laptop ? LAPTOP : this.level === 'light' && this.strong ? CLEAR : LOOKS[this.level]; }
  private strong = false; private arrives = 0; private since = 0; private stood = { x: 0, z: 0 };
  /** Streets and houses are being built around here, or somebody has just travelled: slow pictures say nothing about the phone then. Not for ever, or it could never get easier for one that drives. */
  private arriving(time: number) {
    const { x, z } = this.look, far = Math.hypot(x - this.stood.x, z - this.stood.z) > 25; this.stood.x = x; this.stood.z = z;
    if (far) { this.since = 0; this.arrives = time + 8000; } else if (this.south?.working || this.placing) this.arrives = Math.max(this.arrives, time + 1500);
    if (time > this.arrives) { this.since = 0; return false; } this.since ||= time; return time - this.since < 25_000;
  }
  private placing = false; private unseen!: Behind;
  get says() { return this.level; }
  private wide = [0, 0];
  private size(w: number, h: number) {
    const css = this.canvas; if (this.count % 15 === 0 || !this.wide[0]) this.wide = [css.clientWidth || w, css.clientHeight || h];
    const [W0, H0] = this.wide, L = this.shows, dpr = Math.min(this.q.dpr, L.dpr, window.devicePixelRatio || 1, Math.sqrt(Math.min(this.q.pixels, L.pixels) / (W0 * H0))) * this.quality, a = Math.round(W0 * dpr), b = Math.round(H0 * dpr);
    // A restored or pre-sized canvas can already match the viewport on frame one.
    if (Math.abs(this.camera.aspect-W0/H0)>.001) this.shape(W0/H0);
    if (this.eyes) { // drawn with fewer pixels than the page has, and sharpened up to them; the last step, onto the page, costs something for every pixel of a huge screen
      const full = Math.min(this.q.dpr, window.devicePixelRatio || 1, Math.max(1, Math.sqrt(12e6 / (W0 * H0)))), k = Math.min(full, L.dpr, Math.sqrt(Math.min(this.q.pixels, L.pixels) / (W0 * H0))) * this.quality, A = Math.round(W0 * full), B = Math.round(H0 * full);
      this.eyes.size(Math.round(W0 * k), Math.round(H0 * k), k > 1.3); if (css.width !== A || css.height !== B) { this.renderer.setPixelRatio(1); this.renderer.setSize(A, B, false); this.shape(W0 / H0); } return;
    }
    if (css.width !== a || css.height !== b) { this.renderer.setPixelRatio(1); this.renderer.setSize(a, b, false); this.shape(W0 / H0); }
  }
  /** Another shape of the screen. The angle is left alone otherwise: a sharper or softer picture must not zoom. */
  private shape(aspect: number) { if (Math.abs(aspect - this.camera.aspect) > 0.001) { this.camera.aspect = aspect; this.camera.fov = this.angle(); } this.camera.updateProjectionMatrix(); }
  /** ms between two pictures while something moves. A real graphics card draws every one the screen can show. */
  get gap() { return this.phone || this.q.quick ? 1000 / 60 : beat(this.screen, this.pacer.full); }
  private screen = 1000 / 60; private turns: number[] = []; private fastest: number[] = []; private turned = 0;
  /** Called for every turn of the screen, also those without a picture: how fast is it? A busy page misses turns, so the fastest of the last seconds counts. */
  blink(now: number) {
    const ms = now - this.turned; this.turned = now; if (ms > 250 || ms < 1) return; this.turns.push(ms); if (this.turns.length < 60) return;
    this.fastest.push(Math.max(1000 / 240, this.turns.sort((a, b) => a - b)[15])); this.turns = []; if (this.fastest.length > 12) this.fastest.shift(); this.screen = Math.min(...this.fastest);
  }
  /** Fewer pixels when the computer has to work hard for them, more again when it does not. When that is not enough: no shadows, then the map. */
  private pace(ms: number, time: number) {
    if (this.arriving(time)) { this.slow = this.frames = 0; return; }
    if (ms > 1500 || (this.count < 100 && ms > 85)) return; // tab was away, or a one-off shader compile during entry
    this.slow += ms; this.took.push(ms); if (this.frames < 45 && this.slow < 2500) return;
    const mean = typical(this.took), half = this.calm || !(document.hasFocus() || navigator.webdriver), late = mean > (half ? 44 : this.phone ? 27 : this.gap * (this.q.quick ? 1.3 : 1.2)), gpu = this.meter.ms, before = this.quality; this.frames = 0; this.slow = 0;
    if (!half || late) this.pacer.step(mean, late, gpu); if (!this.phone && !this.q.quick && this.quality !== before) sharpness(this.quality);
    // Too slow five times in a row: a level lower, before the shadows or the whole picture go
    this.tired = this.auto && (this.phone || ((this.quality <= this.pacer.least || this.pacer.futile) && document.hasFocus())) && mean > (this.calm ? 50 : 38) && this.count > 700 /* while everything still arrives it says nothing */ ? this.tired + 1 : 0;
    if (this.tired >= 5 && this.level !== 'light' && (this.phone || this.level !== 'middle')) { this.take(LEVELS[LEVELS.indexOf(this.level) - 1]); this.onLevel(this.level); return; }
    this.bad = mean > 50 && (this.quality <= this.pacer.least || this.pacer.futile) && this.count > 100 ? this.bad + 1 : 0; if (this.bad < 3) return;
    this.bad = 0; if (this.sun.castShadow && this.level !== 'light') this.sun.castShadow = false; else if (mean > 80) this.onStruggle();
  }
  /** Nothing nearby moves and nobody looks around: half as many pictures do. */
  calm = false; /** shapes that still wait for simpler versions */ get undone() { return undone(); } private seenAt = new THREE.Matrix4(); private restless = 0;
  private rest(s: Scene) {
    const e = this.camera.matrixWorld.elements, o = this.seenAt.elements, eye = this.camera.position, close = (x: number, y: number, d: number) => Math.hypot(x - eye.x, y - eye.z) < d;
    if (e.some((v, i) => Math.abs(v - o[i]) > 0.0015) || s.actors.some((a) => !/^(idle|sit|talk|type|sip|work)$/.test(a.anim) && close(a.x, a.y, 11)) || s.bursts?.length || (s.dog && /walk|trot|slink|bark/.test(s.dog.anim) && close(s.dog.x, s.dog.y, 11)) || s.cars?.some((c) => c.mine || (c.siren && close(c.x, c.y, 90)) || (c.names && close(c.x, c.y, 45))) || s.actors.some((a) => (a.ride && close(a.x, a.y, 45)) || a.raise !== undefined || a.leap !== undefined || a.hand === GUITAR) || this.lens) this.restless = s.time;
    this.seenAt.copy(this.camera.matrixWorld); const calm = s.time - this.restless > 700; if (calm !== this.calm) { this.calm = calm; this.slow = this.frames = 0; } // another speed is measured anew
  }

  private surround(n: number) {
    this.envNight = n; this.sky.uniforms.night.value = n; this.sky.uniforms.boost.value = 1; this.sky.uniforms.below.value = 1; this.envGrey = this.grey; const old = this.envMap; this.envMap = flat(() => this.env.fromScene(this.envScene, 0.02)); this.scene.environment = this.envMap.texture; old?.dispose(); this.sky.uniforms.below.value = 0;
    for (const l of this.lit) l.material.emissiveIntensity = l.day + (l.night - l.day) * n;
  }
  /** The ball around everything the lamps reach, for tune.ts. */
  private shines(eye: THREE.Camera) {
    const on = this.lamps.filter((l) => l.intensity > 0), c = this._d.set(0, 0, 0); if (!on.length) { LIT.value.set(0, 0, 0, 0); return; }
    for (const l of on) c.add(l.position); c.divideScalar(on.length); const r = Math.max(...on.map((l) => l.position.distanceTo(c) + l.distance)); c.applyMatrix4(eye.matrixWorldInverse); LIT.value.set(c.x, c.y, c.z, r);
  }
  private lampsIn = 0; private lampsAt = new THREE.Vector3(1e9, 0, 0); private _c = new THREE.Color();
  private light(s: Scene, x: number, z: number) {
    const n = s.night, day = 1 - n;
    // The clock blends the sky at twilight. Keep both cached shadow maps on the same bearing.
    const low = 4 * n * day, elevation = .89 - .68 * Math.round(low * 120) / 120;
    if (Math.abs(this.solar.y - Math.sin(elevation)) > 1e-5) {
      const az = Math.atan2(.43, .46), horizontal = Math.cos(elevation);
      this.solar.set(horizontal * Math.cos(az), Math.sin(elevation), horizontal * Math.sin(az));
      this.farsun?.follow(this.sun, this.solar); this.farsun?.again(); this.still?.again();
      this.eyes?.haze.sun.value.copy(this.solar); this.renderer.shadowMap.needsUpdate = true;
    }
    const w = this.aloft ? { rain: 0, wet: 0 } : weather(Date.now()); this.grey = this.aloft ? snowfall(Date.now()) * 0.8 : Math.min(1, w.rain + w.wet * 0.35); AIR.value.set(w.wet, w.rain, (s.time / 1000) % 1000, n); this.sky.uniforms.grey.value = this.grey; const g = this.grey;
    if (Math.abs(n - this.envNight) > 0.06 || this.envNight < 0 || Math.abs(g - this.envGrey) > 0.2 || (g !== this.envGrey && (g === 0 || g === 1))) this.surround(n);
    const k = this.inside; this.scene.environmentIntensity = (0.77 - 0.4 * k) * (0.35 + 0.65 * day) * (1 + 0.15 * g) + n * 0.9;
    this.sun.intensity = (5.15 * day + 0.4 * n) * (1 - 0.97 * g); this.sun.color.set('#ffeace').lerp(this._c.set('#ff9350'), low * .84).lerp(this._c.set('#8ea6d8'), THREE.MathUtils.smoothstep(n,.51,.86));
    this.fill.intensity = 0.24 + 0.33 * k + 0.12 * n + .44 * g; this.fill.color.set(k > 0.5 ? '#ffe9cd' : '#bfd5f4');
    const fog = this.scene.fog as THREE.FogExp2; fog.density = 0.00165 * (1 + 1.6 * g + 3 * n * (1 - n)) + (this.aloft || this.shows.far === Infinity ? 0 : 0.75 / this.shows.far); /* what is left out fades into the mist */ fog.color.set('#b7c9d9').lerp(this._c.set('#9aa5ae'), g).lerp(this._c.set('#0b101c'), n); drops.uniforms.light.value = 0.25 + 0.75 * day;
    this.renderer.toneMappingExposure = 0.83 + 0.42 * k + .13 * g + .09 * low;
    // The nearest lamps really shine
    if (Math.hypot(this.lampsAt.x - x, this.lampsAt.z - z) > 0.12 || this.lampsAt.y !== n || Math.abs(this.lampsIn - k) > 0.02) {
      this.lampsIn = k; const sunny = Math.max(.28, k, Math.min(1, n * 4)); // by day nobody outside sees what the lamps in the bar do
      this.lampsAt.set(x, n, z);
      const want: { p: THREE.Vector3; i: number; d: number }[] = [], add = (p: THREE.Vector3, i: number) => { const d = Math.hypot(p.x - x, p.z - z); if (d < 26) want.push({ p, i, d }); };
      for (const p of this.indoor) add(p, 11 * sunny); if (n > 0.05) for (const p of this.outdoor) add(p, 26 * n);
      want.sort((a, b) => a.d - b.d);
      this.lamps.forEach((l, i) => { const q = want[i]; if (!q || q.i < 0.3) { l.intensity = 0; return; } l.position.copy(q.p); l.position.y += heightAt(q.p.x, q.p.z); const edge = want[this.lamps.length]?.d ?? 26; l.intensity = q.i * Math.min(1, (edge - q.d) / 2.5 + 0.15); });
    }
    // Shadows only around the player, in whole texels so they do not shimmer
    const r = this.sun.shadow.camera.right, tex = (2 * r) / this.sun.shadow.mapSize.x, f = 0.35 * r, cx_ = Math.round((x - Math.sin(this.yaw) * f) / tex) * tex, cz_ = Math.round((z - Math.cos(this.yaw) * f) / tex) * tex, t = this.sun.target.position, [cx, cz] = this.still ? middle(t.x, t.z, cx_, cz_) : [cx_, cz_];
    const up = Math.round(heightAt(cx, cz) / tex) * tex; this.sun.target.position.set(cx, up, cz); this.sun.position.set(cx, up, cz).addScaledVector(this.solar, 60);
  }

  /** During the rockets whoever stands on the square and leaves the camera alone looks up at them, and back down afterwards. */
  private turnedAt = -1e9; private lifted: number | undefined;
  private gaze(me: Actor | undefined, ride: boolean, dt: number, time: number) {
    const up = this.shells.lights.visible && !!me && !ride && !me.seat && !this.lens && me.anim === 'idle' && onSquare(me.x, me.y, 45) && time - this.turnedAt > 2500, k = 1 - Math.exp(-dt * 1.3);
    if (up && this.pitch > -0.16) { this.lifted ??= this.pitch; this.pitch += (-0.16 - this.pitch) * k; } else if (!up && this.lifted !== undefined) { this.pitch += (this.lifted - this.pitch) * k * 2; if (Math.abs(this.lifted - this.pitch) < 0.005) this.lifted = undefined; }
  }

  private hold = 0;
  private place(s: Scene, me: Actor | undefined, ride: Ride | undefined, dt: number, time: number) {
    const cam = this.camera;
    if (this.tv && me) {
      const { eye, look, fov } = this.tv; cam.position.set(eye[0], heightAt(eye[0], eye[2]) + eye[1], eye[2]); this.look.set(look[0], heightAt(look[0], look[2]) + look[1], look[2]); cam.lookAt(this.look); if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
      this.yaw = 0; this.near = cam.position.distanceTo(this.look); this.fresh = true; this.inside += (0 - this.inside) * (1 - Math.exp(-dt * 3)); return;
    }
    if (!me && !ride) { // the title screen drifts along the bar and over the river
      const t = time / 24000, x = OX + 6 + Math.sin(t) * 15, z = OY - 13.5 + Math.cos(t * 1.3) * 3.5; this.eye.set(x, heightAt(x, z) + 3.1 + Math.sin(t * 0.7) * 0.8, z); this.look.set(OX + 13 + Math.sin(t * 0.8) * 7, 1.7, OY + 0); cam.position.copy(this.eye); cam.lookAt(this.look); this.yaw = 0; this.inside += (0 - this.inside) * 0.05; return;
    }
    const at = (ride ?? me)!, seated = !!me?.seat, h = ride ? 1.45 : me && seated ? 1.12 + this.lift(me) - rise(me.x, me.y) : me && isPig(me.outfit.look) ? 1.05 : 1.52, floor = rise(at.x, at.y), up = floor + (me?.air ?? 0) * 0.45, k = this.fresh ? 1 : 1 - Math.exp(-dt * 16);
    this.look.lerp(new THREE.Vector3(at.x, h + up + heightAt(at.x, at.y), at.y), ride ? 1 : k);
    // A little over the right shoulder
    const wide = this.angle(), f = this.lens > 1 ? (Math.atan(Math.tan((wide * Math.PI) / 360) / this.lens) * 360) / Math.PI : wide + (ride && this.phone && cam.aspect > 1 ? PHONE.wide : 0) + 9 * (ride ? this.car.fast : this.feel.fast); if (Math.abs(cam.fov - f) > 0.01) { cam.fov += (f - cam.fov) * (1 - Math.exp(-dt * (this.lens > 1 ? 14 : 7))); cam.updateProjectionMatrix(); }
    if (!ride) this.car.reset(); const back = ride ? (this.first ? (this.car.on ? 1 : 0) : this.car.back) : 0, tall = cam.aspect < 1 ? REAR.upright : 0, pitch = this.pitch + (Math.max(REAR.pitch, this.pitch) - this.pitch) * back;
    const usual = this.lens ? 0 : ride ? (isMoped(ride.color) ? 2.1 : 3.6) + this.dist * 0.95 + tall + (this.phone ? PHONE.far : 0) + this.car.fast * 1.2 : seated ? Math.min(this.dist, 5) : this.dist, want = usual + (REAR.far + tall - usual) * back, cp = Math.cos(pitch), dir = new THREE.Vector3(Math.sin(this.yaw) * cp, Math.sin(pitch), Math.cos(this.yaw) * cp), side = ride || this.lens ? 0 : Math.min(0.38, want * 0.1), o = this.look.clone().add(new THREE.Vector3(Math.cos(this.yaw) * side, 0.12, -Math.sin(this.yaw) * side));
    // What stands around: from the head outwards, so that nothing the head is already beside pushes the camera into it
    const eye = this.look, boom = this.boom, up0 = eye.y - heightAt(eye.x, eye.z); boom.around(eye.x, up0, eye.z, o.x + dir.x * want, o.z + dir.z * want, s.cars);
    if (this.high(o.x, o.z) > o.y - heightAt(o.x, o.z) || boom.hits(o.x, o.y - heightAt(o.x, o.z), o.z, true)) o.copy(this.look);
    const drawn = this.drawn, tip = o.clone().addScaledVector(dir, want), aside = o.distanceTo(eye); drawn.tend(eye.x, eye.z); drawn.around(eye, tip);
    if (aside > 0.01 && drawn.free(eye, o.clone().sub(eye).divideScalar(aside), aside + 0.15) < aside + 0.15) o.copy(eye);
    const under = this.roofed(at.x, at.y); let free = want;
    if (this.own && !this.lens) { // from the eyes; the cars have no inside, so there from above the bonnet
      const nose = ride && isMoped(ride.color) ? -0.02 : 0.78, x = at.x + (ride ? Math.sin(ride.a) * nose : -Math.sin(this.yaw) * 0.16), z = at.y - (ride ? Math.cos(ride.a) * nose : Math.cos(this.yaw) * 0.16);
      cam.position.set(x, ride ? heightAt(x, z) + rise(x, z) + (nose < 0 ? 1.6 : 1.45) : this.look.y + 0.2, z); cam.lookAt(cam.position.clone().addScaledVector(dir, -4)); this.near = 0.35; this.fresh = false;
      this.inside += ((under ? 1 : 0) - this.inside) * (1 - Math.exp(-dt * 3)); return;
    }
    const shut = (d: number) => {
      const x = o.x + dir.x * d, z = o.z + dir.z * d, y = o.y + dir.y * d - heightAt(x, z), hit = [[0.16, 0], [-0.16, 0], [0, 0.16], [0, -0.16]].some(([a, b]) => { const q = this.high(x + a, z + b); return q > 0 && (under ? !this.door(x, y, z) : y < q); });
      return hit || boom.hits(x, y, z, true) || y < 0.22 + (under ? up : 0) || (under && y > CEILING + up - 0.3);
    };
    // To the millimetre and not to the next step, or the camera trembles while one walks along something
    for (let d = 0.1; d <= want + 0.25; d += 0.08) if (shut(d)) { let lo = d - 0.08, hi = d; for (let i = 0; i < 6; i++) { const m = (lo + hi) / 2; if (shut(m)) hi = m; else lo = m; } free = Math.max(0.35, lo - 0.12); break; }
    if (!this.lens) free = Math.max(0.35, Math.min(free, drawn.free(o, dir, free + 0.12) - 0.12));
    const was = this.near, fresh = this.fresh, quick = !!ride && this.car.fast > 0.02;
    // In a car it does not go out again between one parked car and the next: it waits a moment, and then goes slowly
    this.hold = ride && !fresh && free < this.near - 0.03 ? 0.7 : Math.max(0, this.hold - dt);
    this.near += (free - this.near) * (this.fresh || free < this.near ? 1 - Math.exp(-dt * 40) : this.hold ? 0 : 1 - Math.exp(-dt * (ride ? 2.2 : 5))); if (this.near > free) this.near = free; this.fresh = false;
    // Thin things may stand between the two, only the camera itself is never in one: on this side of it then
    if (!this.lens && !quick) { // a post one drives past is gone with the next picture
      const inIt = (d: number) => { const p = tip.copy(o).addScaledVector(dir, d); return boom.hits(p.x, p.y - heightAt(p.x, p.z), p.z) || drawn.touches(p); };
      // Pressed against something it stays where it was. Out a little and back again with every picture is what made everybody flicker
      if (inIt(this.near)) {
        if (!fresh && was < this.near && was >= 0.35 && !inIt(was)) this.near = was;
        else for (let d = this.near - 0.05; d >= 0.35; d -= 0.05) if (!inIt(d)) { let hi = d + 0.05; for (let i = 0; i < 5; i++) { const m = (d + hi) / 2; if (inIt(m)) hi = m; else d = m; } this.near = d; break; }
      }
    }
    cam.position.copy(o).addScaledVector(dir, this.near); const aim = o.clone().addScaledVector(dir, -4); if (ride && back) aim.lerp(new THREE.Vector3(o.x - Math.sin(ride.a) * REAR.behind, o.y - 0.8, o.z + Math.cos(ride.a) * REAR.behind), back); cam.lookAt(aim); if (this.feel.sink) { cam.position.y -= Math.min(this.feel.sink, 0.12); this.feel.sink = this.feel.sink < 0.004 ? 0 : this.feel.sink * Math.exp(-dt * 11); }
    this.inside += ((under ? 1 : 0) - this.inside) * (1 - Math.exp(-dt * 3));
  }
  /** A step of mine from one spot to another, along what is really drawn. Indoors every table and chair has a place in solid.ts. */
  walk(ox: number, oy: number, x: number, y: number) { return this.roofed(x, y) || this.roofed(ox, oy) ? { x, y } : this.drawn.step(ox, oy, x, y, (a, b) => heightAt(a, b) + rise(a, b), (a, b) => !stuck(this.world, a, b)); }
  /** The camera may look through the open doors. */
  private door(x: number, y: number, z: number) { const a = x - OX, b = z - OY; return y < 2.35 && ((a > 14.1 && a < 15.9 && b < 0) || (a > 2.8 && a < 4.2 && b > 0.1 && b < 1.1)); }
  private lift(a: Actor) { return a.ride ? rise(a.x, a.y) + (isPig(a.outfit.look) ? 0.62 : 0) : a.air ? a.air + rise(a.x, a.y) : a.seat && this.world.tables[a.seat.table].tall ? STOOL + rise(a.x, a.y) : rise(a.x, a.y); }

  draw(c: Ctx, width: number, height: number, s: Scene) {
    try { this.paint(c, width, height, s); } catch (e) { console.error('3D', e); this.lost = true; this.losses = 9; this.onStruggle(); } // the map still works
  }
  /** One picture of everything as it stands. */
  private shoot() {
    if (!this.eyes) { this.renderer.render(this.scene, this.camera); return; }
    this.eyes.rich = this.quality > this.pacer.least * 1.27; this.eyes.draw(this.scene, this.camera, this.dark, this.lens || this.own ? 14 : Math.max(1.5, this.near), this.lens > 1.5 ? 6 : 0);
  }
  private paint(c: Ctx, width: number, height: number, s: Scene) {
    const dt = Math.min(0.1, (s.time - this.last) / 1000 || 0.016), time = s.time; this.pace(time - this.last, time); this.last = time;
    if (++this.count === 12) void this.further();
    if (this.count === 3) { go(); for (const o of this.lasting) lean(o); if (this.south) shedAll(this.south.group); if (this.bottom) shedAll(this.bottom); void Dog3D.make(this.q.quick).then(async (d) => { await prepared(d.root); this.dog = d; this.scene.add(d.root); }); }
    arrive(); tend(); this.size(width, height); SIGHT.pixel = (2 * Math.tan((this.camera.fov * Math.PI) / 360)) / (this.eyes?.height || this.canvas.height); SIGHT.pixel *= this.shows.rough; SIGHT.eye.copy(this.camera.position);
    const me = s.actors.find((a) => a.id === s.me), ride = s.me ? s.cars?.find((q) => q.mine) : undefined, x = ride?.x ?? me?.x ?? s.camX, z = ride?.y ?? me?.y ?? s.camY;
    this.gaze(me, !!ride, dt, time); this.place(s, me, ride, dt, time); if (this.car.back && !this.guides.mesh.parent) this.scene.add(this.guides.mesh); this.guides.update(ride?.steer === undefined ? undefined : { x: ride.x, y: ride.y, a: ride.a, steer: ride.steer }, this.car.back); this.camera.updateMatrixWorld(); this.shift(aloft(x)); this.view.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse)); this.doors(s.actors, this.camera.position, dt, !this.q.quick); if (!this.aloft) this.south?.update(x, z, time); this.cars.update(x > SHOWN[0].x - 400 ? [...(s.cars ?? []), ...FOR_SALE] : this.aloft ? [...(s.cars ?? []), ...LEFT] : s.cars ?? [], dt, s.night, x, z, this.inSight); this.oil.update(s.cars ?? [], dt); this.litter.update(s.litter); this.siren.update(s.cars ?? [], time); this.light(s, x, z); if (!this.aloft) { this.grow(x, z); this.flow(time); } wind.value = time / 1000; drops.uniforms.time.value = time / 1000;

    const cam = this.camera, eye = cam.position, shade = this.sun.castShadow ? this.sun.shadow.camera.right : 0, sx = this.sun.target.position.x, sz = this.sun.target.position.z;

    // The nearest people are drawn in full; in a crowd, and until their clothes have arrived, the others are simple figures. Whoever is behind the camera costs nothing
    const seen = this.seen, back = this.back, near = this.nearby, ahead = cam.getWorldDirection(this._d); seen.clear(); back.length = near.length = 0;
    for (const a of s.actors) {
      const dx = a.x - eye.x, dz = a.y - eye.z, d = Math.hypot(dx, dz); if (d > 75 || (a.id !== s.me && dx * ahead.x + dz * ahead.z < -2.5)) continue;
      near.push({ a, d: a.id === s.me ? -1 : this.people.get(a.id)?.root.visible ? d * 0.85 : d }); // no changing back and forth at the edge
    }
    near.sort((a, b) => a.d - b.d);
    const most = Math.round((this.q.quick ? 14 : 34) * this.shows.folk * Math.max(0.5, this.quality)); let made = 0;
    near.forEach(({ a }, i) => {
      let p = this.people.get(a.id); const me = a.id === s.me, own = me && this.own && !this.lens && !this.tv, hide = me && this.near < 0.75 && !(own && !isPig(a.outfit.look));
      if ((!p || !p.same(a.outfit)) && (i < most || me) && (made < 3 || me) && (isPig(a.outfit.look) ? pigReady(this.q.quick) : dressed(a.outfit))) {
        made++; if (p?.ready) this.was.set(a.id, p); else if (p) this.scene.remove(p.root); const q = p = isPig(a.outfit.look) ? new Pig3D(a.outfit) : new Person(a.outfit); this.people.set(a.id, q); q.used = time; q.root.visible = false; this.scene.add(q.root);
        void Promise.race([prepared(q.root), new Promise((ok) => setTimeout(ok, 3000))]).then(() => { q.ready = true; });
      }
      // In the old clothes until the new ones are ready
      const old = this.was.get(a.id); if (old) { if (p?.ready) { this.scene.remove(old.root); this.was.delete(a.id); } else p = old; }
      if (!p?.ready || (i >= most && !me)) { if (!hide && !own) back.push(a); return; }
      seen.add(a.id); p.used = time; const d = Math.hypot(a.x - eye.x, a.y - eye.z), cast = shade > 0 && Math.hypot(a.x - sx, a.y - sz) < shade + 3;
      p.root.visible = !hide; if (me && p instanceof Person) p.headless(own); p.update(own && !a.seat && !a.ride && a.raise === undefined && !a.over && !a.stumble && !a.reaction ? { ...a, angle: this.yaw - Math.PI } : a, dt, time, this.lift(a), p.every(d)); paintBruise(p.root, a.bruise ?? 0); p.detail(d < 13, cast, d);
    });
    this.crowd.draw(back, this.lifts);
    for (const [id, p] of this.people) if (!seen.has(id)) { p.root.visible = false; if (time - p.used > 20_000) { this.scene.remove(p.root); this.people.delete(id); } }
    for (const [id, p] of this.was) if (!seen.has(id)) { this.scene.remove(p.root); this.was.delete(id); }
    if (this.dog) { this.dog.root.visible = !!s.dog; if (s.dog) this.dog.update(s.dog, dt, time); }
    this.tables(s); this.leash(s);
    { const a = s.actors.find((q) => q.smoking); this.smoker.update(a && (this.people.get(a.id) as Person | undefined), a?.clock ?? 0, dt, eye); }
    // Far away: simpler trees, less fur, and no chairs behind windows you cannot make out
    if (!this.aloft) this.unseen.look(eye);
    { const f = Math.hypot(ahead.x, ahead.z) || 1; (this.aloft ? this.mountain?.look ?? (() => {}) : this.trees)(eye.x, eye.z, ahead.x / f, ahead.z / f, Math.abs(ahead.y) > 0.55 ? 3 : Math.atan(Math.tan((this.camera.fov * Math.PI) / 360) * this.camera.aspect) + (Math.abs(ahead.y) > 0.3 ? 0.35 : 0.1), this.unseen.sky); } if (s.dog && this.dog) { const dx = s.dog.x - eye.x, dz = s.dog.y - eye.z, d = Math.hypot(dx, dz); this.dog.look(d); if (d > 90 || (d > 4 && dx * ahead.x + dz * ahead.z < -2)) this.dog.root.visible = false; }
    const away = Math.hypot(eye.x - (BAR.x0 + BAR.x1) / 2, eye.z - (BAR.y0 + BAR.y1) / 2) > 75; for (const o of this.indoors) o.visible = !away;
    { const [a, b] = stationAt(15, 5); this.station.visible = Math.hypot(eye.x - a - OX, eye.z - b - OY) < 170; } this.gates(dt);
    const u = (this.smoke.material as THREE.ShaderMaterial).uniforms; u.time.value = time / 1000; (u.busy.value as Float32Array).fill(0); for (const a of s.actors) if (a.seat && a.seat.table < 32) (u.busy.value as Float32Array)[a.seat.table] = 1;
    // Whoever moves takes the shadows along in every picture, or falls into the old one; while all stand, every second or third will do
    if (this.shade.due([s.actors, s.cars ?? [], s.dog ? [{ id: 0, x: s.dog.x, y: s.dog.y }] : []], sx, sz, shade * 1.65 + 3 /* the light comes at a slant, so its square reaches further on the ground */, this.inside > 0.9 || s.night > 0.9 ? 3 : 2) || this.count < 5) this.renderer.shadowMap.needsUpdate = true;
    this.shells.update(s.bursts, time, (this.eyes?.height || this.canvas.height) / (2 * Math.tan((this.camera.fov * Math.PI) / 360))); SPARKLING.value = (time / 1000) % 1000;
    this.touch.update(s, x, z); this.rain.update(eye, time / 1000, this.inside > 0.5 ? 0 : AIR.value.y, 1 - 0.75 * s.night);
    if (this.aloft) this.mountain?.update({ eye, time, now: Date.now(), night: s.night, big: (this.eyes?.height || this.canvas.height) / (2 * Math.tan((this.camera.fov * Math.PI) / 360)), snow: this.inside > 0.5 ? 0 : snowfall(Date.now()), actors: s.actors, sleds: s.sleds ?? [] });
    this.dark = s.night;
    if (this.eyes && this.farsun) { const h = this.eyes.haze, low = 4 * s.night * (1 - s.night); /* most at dawn and dusk */ h.much.value = (1 - s.night) * (1 - this.grey) * (1 - 0.75 * this.inside) * (2.3 + 1.5 * low); h.colour.value.copy(this.sun.color); h.into.value = this.farsun.matrix; }
    this.far.look(this.camera.position, this.aloft ? Infinity : this.shows.far); if (!this.shows.shade && this.count > 5) this.renderer.shadowMap.needsUpdate = false;
    this.meter.begin(); this.shoot(); if (!this.aloft) this.probe?.tend(x, z, s.night, this.grey, this.inside > .5); this.meter.end();
    this.labels(c, s, width, height, dt); this.rest(s);
  }

  private view = new THREE.Frustum(); private ball = new THREE.Sphere(); private inSight = (x: number, z: number, r: number) => { this.ball.center.set(x, 1, z); this.ball.radius = r; return this.view.intersectsSphere(this.ball); };
  private seen = new Set<string>(); private back: Actor[] = []; private nearby: { a: Actor; d: number }[] = []; private lifts = (a: Actor) => this.lift(a); private _d = new THREE.Vector3();

  /** From the hand of whoever walks Serdzho to his collar, hanging lower when it is slack. */
  private leash(s: Scene) {
    const l = s.leash, a = l && s.actors.reduce<Actor | null>((b, q) => (!b || Math.hypot(q.x - l.x, q.y - l.y) < Math.hypot(b.x - l.x, b.y - l.y) ? q : b), null), p = a && this.people.get(a.id);
    this.rope.visible = !!p?.root.visible; if (!l || !p || !this.rope.visible) return;
    const from = this.hand(p, 1), to = new THREE.Vector3(l.dx, 0.5, l.dy), d = from.distanceTo(to), mid = from.clone().add(to).multiplyScalar(0.5); mid.y = Math.max(0.05, mid.y - Math.max(0, 2 - d) * 0.4 - 0.06);
    this.rope.geometry.dispose(); this.rope.geometry = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(from, mid, to), 14, 0.009, 5);
  }
  private hand(p: Person | Pig3D, i: number) { return p.rig.hands[i].clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), p.root.rotation.y).add(p.root.position); }

  /** Drinks, laptops and batteries, as they come and go. */
  private tables(s: Scene) {
    const seen = new Set<string>(), put = (key: string, make: () => THREE.Object3D, x: number, y: number, z: number, turn = 0) => { let o = this.placed.get(key); if (!o) { o = make(); o.traverse((m) => { m.castShadow = true; m.receiveShadow = true; }); this.placed.set(key, o); this.onTables.add(o); } o.position.set(x, y, z); o.rotation.y = turn; seen.add(key); return o; };
    for (const a of s.actors) {
      if (a.holds) { const p = this.people.get(a.id); if (p?.root.visible) { const h = this.hand(p, a.holds.tray ? 1 : 0); if (!a.seat && !a.npc && !a.holds.tray) put(`${a.id}g`, things.togo, h.x, h.y - 0.05, h.z, p.root.rotation.y); else if (a.holds.tray) { put(`${a.id}t`, things.tray, h.x, h.y + 0.015, h.z); put(`${a.id}h${a.holds.drink}`, () => drink(a.holds!.drink), h.x, h.y + 0.03, h.z); } else put(`${a.id}h${a.holds.drink}`, () => drink(a.holds!.drink), h.x, h.y - 0.05, h.z, p.root.rotation.y); } }
      if (a.hand) { const p = this.people.get(a.id), code = a.hand; if (p?.root.visible) { const seed = a.id.charCodeAt(0) + a.id.charCodeAt(1), make = () => held(code, seed); if (code === GUITAR) { const r = p.root.rotation.y, up = (a.seat ? 0.78 : p instanceof Pig3D ? 0.9 : 1.03) + p.root.position.y, o = put(`${a.id}x${code}`, make, a.x + Math.sin(r) * 0.17, up, a.y + Math.cos(r) * 0.17, r); o.rotation.z = 0.24; } else { const h = this.hand(p, 0); put(`${a.id}x${code}`, make, h.x, h.y, h.z, p.root.rotation.y); } } }
      if (!a.seat) continue;
      const t = this.world.tables[a.seat.table], d = a.seat.dir, own = t.turn, top = (t.top ?? (t.tall ? 1.075 : 0.756)) + rise(a.x, a.y), turn = own === undefined ? (a.heading * Math.PI) / 4 : [0, -Math.PI / 2, Math.PI / 2, Math.PI][d] + own, fx = own !== undefined ? Math.sin(turn) : d === 1 ? -1 : d === 2 ? 1 : 0, fz = own !== undefined ? Math.cos(turn) : d === 0 ? 1 : d === 3 ? -1 : 0, rx = -fz, rz = fx; // forwards, and to their right
      const ex = own !== undefined ? a.x + fx * 0.36 : d === 2 ? t.x : d === 1 ? t.x + t.w : a.x, ez = own !== undefined ? a.y + fz * 0.36 : d === 0 ? t.y + 0.04 : d === 3 ? t.y + t.h - 0.04 : a.y, at = (f: number, r: number): [number, number] => [ex + fx * f + rx * r, ez + fz * f + rz * r], in1 = t.tall ? 0.2 : 0.24;
      if (a.laptop) { const [x, z] = at(t.tall ? 0.22 : 0.23, 0), o = put(`${a.id}l`, () => things.laptop(), x, top, z, turn + Math.PI); things.lid(o, a.laptop === 'open'); }
      if (a.bank) { const [x, z] = at(t.tall ? 0.28 : 0.34, -0.3); put(`${a.id}b`, things.bank, x, top, z, turn + 0.3); }
      if (a.plate) { const [x, z] = at(t.tall ? 0.2 : 0.25, 0), { food: f, left } = a.plate; put(`${a.id}p${f}${left}`, () => food(f, left), x, top, z, turn); }
      if (a.cup != null) { const [x, z] = at(a.plate ? 0.34 : in1, a.plate ? 0.25 : a.laptop ? 0.27 : 0.17), cup = a.cup; put(`${a.id}c${cup}`, () => drink(cup), x, top, z, turn); }
    }
    if (s.ready) put(`ready${s.ready.drink}`, () => drink(s.ready!.drink), s.ready.x, 1.145, s.ready.y);
    for (const [k, o] of this.placed) if (!seen.has(k)) { this.onTables.remove(o); this.placed.delete(k); }
    void this.cable;
  }

  private hidden = new Map<string, number>();
  /** Is there a wall between the camera and this spot? */
  private walls = new Map<string, boolean>(); private turnOf = 0;
  /** The same, asked only now and then for each of them. */
  private behindWall(id: string, x: number, y: number, z: number) { let v = this.walls.get(id); if (v === undefined || (this.count + this.turnOf++) % 6 === 0) this.walls.set(id, (v = this.covered(x, y, z))); return v; }
  private covered(x: number, y: number, z: number) { y += heightAt(x, z) + rise(x, z); const e = this.camera.position, d = Math.hypot(x - e.x, z - e.z), n = Math.ceil(d / 0.4); for (let i = 1; i < n; i++) { const t = i / n, px = e.x + (x - e.x) * t, py = e.y + (y - e.y) * t, pz = e.z + (z - e.z) * t; if (this.high(px, pz) > py - heightAt(px, pz) && !this.door(px, py, pz)) { if (this.window(px, py, pz)) continue; return true; } } return false; }
  private window(x: number, y: number, z: number) { const a = x - OX, b = z - OY; return y > 0.7 && y < 2.6 && (b < -1.9 || a < -2.9 || (a > 2.8 && a < 4.2 && b > 2.6 && b < 7)); }

  private labels(c: Ctx, s: Scene, width: number, height: number, dt: number) {
    c.clearRect(0, 0, width, height); this.turnOf = 0;
    const p = new THREE.Vector3(), base = Math.max(1, (s.small ?? 0) * 1.5, Math.min(height / 430, width / (width < height ? 330 : 640))), at = (x: number, y: number, z: number): [number, number, number] | null => { p.set(x, y + heightAt(x, z) + rise(x, z), z).applyMatrix4(this.camera.matrixWorldInverse); const d = -p.z; if (d < 0.2) return null; p.applyMatrix4(this.camera.projectionMatrix); return [((p.x + 1) / 2) * width, ((1 - p.y) / 2) * height, d]; };
    const fade = (id: string, on: boolean) => { const v = this.hidden.get(id) ?? 0, n = v + ((on ? 1 : 0) - v) * (1 - Math.exp(-dt * 10)); this.hidden.set(id, n); return n; };
    const list: { d: number; draw: () => void }[] = [];
    for (const a of s.actors) {
      if (this.first && a.id === s.me) continue;
      const y = a.seat ? 1.42 + this.lift(a) : a.asleep ? 1.2 : (isPig(a.outfit.look) ? 1.2 : 1.92) + (a.air ?? 0), q = at(a.x, y, a.y); if (!q || q[2] > 32 || q[0] < -200 || q[0] > width + 200 || q[1] < -100 || q[1] > height + 200) continue;
      const mine = a.id === s.me, o = mine ? 1 : fade(a.id, !this.behindWall(a.id, a.x, y, a.y)); if (o < 0.03) continue;
      const k = base * (mine ? 1.35 : Math.max(0.95, Math.min(1.75, 5.5 / q[2]))), size = Math.round(7.4 * k);
      list.push({ d: q[2], draw: () => { c.globalAlpha = o * Math.min(1, (32 - q[2]) / 6); if (!mine || a.talking || a.bubble || a.atTable) nameTag(c, a, q[0], q[1], size, k, mine, s.time); if (a.bubble) bubble(c, a.bubble, q[0], q[1] - 10 * k, size, k); c.globalAlpha = 1; } });
    }
    for (const r of s.cars ?? []) {
      const q = r.names && !(this.first && r.mine) ? at(r.x, 1.95, r.y) : null; if (!q || q[2] > 40) continue;
      const k = base * Math.max(0.95, Math.min(1.6, 8 / q[2])); list.push({ d: q[2], draw: () => nameTag(c, { name: r.names, talking: r.talking } as Actor, q[0], q[1], Math.round(7.4 * k), k, r.mine, s.time) });
    }
    if (s.bursts?.length) { const far = (height / 2) / Math.tan((this.camera.fov * Math.PI) / 360); drawBursts(c, s.bursts.filter((b) => { if (b.kind === 'rocket' && b.high) return false; const [x, h, y] = b.kind === 'rocket' ? [b.tx, HIGH, b.ty] : [b.x, b.h, b.y]; return !this.covered(x, h, y) && !(b.kind === 'rocket' && this.inside > 0.5); }), s.time, (x, h, y) => { const q = at(x, h, y); return q && q[2] < 120 ? [q[0], q[1], far / q[2]] : null; }); }
    if (s.dog) { const g = s.dog, q = at(g.x, 1.12, g.y); if (q && q[2] < 26) { const o = fade('dog', !this.behindWall('dog', g.x, 0.8, g.y)), k = base * Math.max(0.95, Math.min(1.6, 5 / q[2])), size = Math.round(7.4 * k); if (o > 0.03) list.push({ d: q[2], draw: () => { c.globalAlpha = o; label(c, 'Серџо', q[0], q[1], size, '#ffc98a'); if (g.hint && !g.bubble) label(c, g.hint, q[0], q[1] - 10 * k, size, '#ffe57a'); if (g.bubble) bubble(c, g.bubble, q[0], q[1] - 10 * k, size, k); c.globalAlpha = 1; } }); } }
    list.sort((a, b) => b.d - a.d).forEach((l) => l.draw());
    if (s.goal) { const q = at(s.goal.x, 2.5 + Math.sin(s.time / 260) * 0.12, s.goal.y); if (q) { const k = Math.max(7, Math.min(20, 90 / q[2])) * base; c.fillStyle = '#ffcf3a'; c.strokeStyle = '#12101f'; c.lineWidth = 2 * base; c.beginPath(); c.moveTo(q[0], q[1] + k); c.lineTo(q[0] - k * 0.75, q[1]); c.lineTo(q[0] + k * 0.75, q[1]); c.closePath(); c.stroke(); c.fill(); } }
    // What floats over my own head is right in front of my own eyes
    if (s.hint && this.first && (s.cars?.some((r) => r.mine) || s.actors.some((a) => a.id === s.me && a.x === s.hint!.x))) label(c, s.hint.label, width / 2, height * 0.62, Math.round(9 * base * 1.2), '#ffe57a');
    else if (s.hint) { const q = at(s.hint.x, (s.cars?.some((r) => r.mine) ? 2.35 : 1.5) + Math.sin(s.time / 260) * 0.03, s.hint.y + 0.5); if (q) label(c, s.hint.label, q[0], q[1], Math.round(9 * base * 1.2), '#ffe57a'); }
  }
}
void W; void H;
