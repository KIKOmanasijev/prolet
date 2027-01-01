/** How much this device can take. Looks at the graphics card first, then at the rest. */
export interface Quality {
  /** a computer whose graphics are a part of the processor */ laptop: boolean;
  /** fewer, smaller things: phones and small computers */ quick: boolean;
  /** hardly a graphics card at all */ weak: boolean;
  /** lamps that really shine at once */ lamps: number;
  /** pixels of the shadow map; 0 for none */ shadow: number;
  /** most pixels drawn per frame (good cards sharpen them up to the page, see lens.ts), and per pixel of the page */ pixels: number; dpr: number;
}
/** What a phone draws. `auto` takes the one the phone seems to be good for, and goes down by itself when it is too slow. */
export type Level = 'light' | 'middle' | 'high'; export type Wish = Level | 'auto';
export interface Look { /** metres one sees houses; Infinity for the whole town */ far: number; /** most pixels per frame */ pixels: number; dpr: number; /** shadows; never drawn less often than shade.ts asks for, or whoever walks flickers in their own old one */ shade: boolean; /** how much rougher far shapes may be */ rough: number; /** the share of people drawn in full */ folk: number }
export const LOOKS: Record<Level, Look> = {
  light: { far: 85, pixels: 0.9e6, dpr: 1.35, shade: false, rough: 3, folk: 0.4 },
  middle: { far: 170, pixels: 1.5e6, dpr: 1.5, shade: true, rough: 1.5, folk: 0.8 },
  high: { far: Infinity, pixels: 9e6, dpr: 9, shade: true, rough: 1, folk: 1 }, // as much as the device is judged to take
};
/** Everything for a laptop without a graphics card of its own: what is far away is simpler, and the last houses are left out. Whoever asks for `high` gets all of it. */
export const LAPTOP: Look = { ...LOOKS.high, far: 170, rough: 1.6, folk: 0.75 };
export const LEVELS: Level[] = ['light', 'middle', 'high'];
/** The level a device starts with, before it has shown what it can do. */
export const starts = (q: Quality, gpu: string, cores: number, memory: number, touch: boolean, strong = false): Level => (q.weak || (touch && !strong && (cores <= 4 && memory <= 4 && !/apple/i.test(gpu) || memory <= 3 || SMALL.test(gpu))) ? 'light' : touch && !strong ? 'middle' : 'high');
/** A phone that plays this easily. iPhones do not say which one they are, but the ones since 2020 have wider screens (390 points and more, three dots each); small and older ones stay in the middle. */
export const strongPhone = (gpu: string, memory: number, short: number, dots: number) => (/apple/i.test(gpu) ? short >= 390 && dots >= 3 : memory >= 8 && /adreno.*\b(7[3-9]\d|8\d\d)\b|immortalis|mali-g7[12]\d|xclipse 9/i.test(gpu));
/** What such a phone gets on top: a sharp picture and finer shadows. */
/** On the lowest level it leaves out things, not dots: what is far away and shadows cost such a phone more than a clear picture. */
export const CLEAR: Look = { ...LOOKS.light, pixels: 1.5e6, dpr: 2 };
export const sharpen = (q: Quality) => { q.pixels = 2.6e6; q.dpr = 2.5; q.shadow = 2048; };

/** ms between two pictures on a screen that shows a new one every `screen` ms: each one it can show, or only every second or third. Always whole steps: 60 pictures on a screen of 100 come now after one step, now after two, and that looks like stumbling. */
export const beat = (screen: number, full: boolean) => screen * Math.max(1, Math.ceil((full ? 6 : 13) / screen - 0.05));
/** How long a picture usually took. The slowest tenth does not count: a street that arrives or a new program is a hitch, and fewer pixels would not have helped. */
export const typical = (took: number[]) => { const l = [...took].sort((a, b) => a - b).slice(0, Math.ceil(took.length * 0.9)); return l.reduce((s, v) => s + v, 0) / (l.length || 1); };

/**
 * How many of its pixels the picture is drawn with, and whether every picture of the screen is drawn: fewer when that makes it faster, and only then.
 * Only late pictures count. How busy the card says it is means nothing on computers: with little to do it clocks down until it is busy again.
 * On phones it does count, there it means heat. A phone that saves its battery shows 30 pictures a second however little there is to draw.
 */
export class Pacer {
  quality: number; /** Draw every picture the screen can show; otherwise about 60. */ full = true;
  /** least: with fewer pixels than this nobody can make out anything any more. start: what it begins with. */
  constructor(readonly least = 0.55, private start = 1, private phone = false) { this.quality = start; }
  private from = 0; private was = 1; private tries = 0; private idle = 0; private late = 0; private good = 0;
  /** No higher than this for so long; after every attempt in vain twice as long. */ private top = 1; private rest = 0; private wait = 12; private slowFor = 0; private slowWait = 60;
  /** Fewer pixels were of no use a while ago. */ get futile() { return this.idle > 0; }
  /** mean: milliseconds a picture took; late: that was too long; gpu: what the graphics card says it needs, 0 when it says nothing. */
  step(mean: number, late: boolean, gpu: number) {
    if (this.idle > 0) this.idle--; if (this.rest > 0 && !--this.rest) this.top = 1; if (!this.full && ++this.slowFor >= this.slowWait && !late && this.quality >= this.top) { this.full = true; this.slowFor = this.late = this.good = 0; return; }
    const heavy = this.phone && gpu > 12.5;
    if (!heavy && !late) { this.late = this.tries = 0; if (this.quality < this.top && ++this.good >= (this.quality < this.start ? 3 : 1) && !(this.phone && gpu >= 8)) { this.good = 0; this.quality = Math.min(this.top, this.quality * 1.07); } return; }
    this.good = 0; if (!heavy && (this.idle || (++this.late < 2 && mean < 60))) return; // once is a hitch
    // The card waits for the processor: no use in taking pixels away
    if (!heavy && !this.phone && gpu > 0 && gpu < mean * 0.45) { this.slower(); return; }
    if (!this.tries) { this.from = mean; this.was = this.quality; }
    if (!heavy && this.tries >= 3 && mean > this.from * 0.92) { this.quality = this.was; this.tries = 0; this.top = 1; this.rest = 0; if (!this.slower()) this.idle = 40; return; }
    // Sixty sharp pictures are better than a hundred blurred ones
    if (this.full && !this.phone && this.quality < 0.62 && this.slower()) { this.quality = Math.max(this.quality, this.was); return; }
    if (this.quality <= this.least) return;
    if (!this.rest) this.wait = Math.min(160, this.wait * 2); this.tries++; this.quality = Math.max(this.least, this.quality * (mean > 60 ? 0.7 : 0.88)); this.top = Math.min(1, this.quality * 1.01); this.rest = this.wait;
  }
  private slower() { if (!this.full) return false; this.full = false; this.slowFor = this.late = this.tries = 0; this.slowWait = Math.min(960, this.slowWait * 2); return true; }
  again() { this.quality = this.start; this.top = 1; this.full = true; this.tries = this.idle = this.rest = this.late = this.good = 0; this.wait = 12; this.slowWait = 60; }
}
const SOFT = /swiftshader|llvmpipe|softpipe|software|basic render/i;
/** Old or tiny graphics: Intel before Iris Xe, small Mali, Adreno and PowerVR, first Radeon and GeForce chips. */
const SMALL = /(intel.*(hd|uhd) graphics|gma |mali-(4|t\d|g[357]\d\b)|adreno.*\b[2-5]\d\d\b|adreno.*\b61\d\b|powervr|videocore|geforce (gt |[6-9]\d\d\d|3\d0m)|radeon (hd|r[2-5]\b))/i;

export function judge(gpu: string, cores: number, memory: number, touch: boolean): Quality {
  const weak = SOFT.test(gpu) || (cores <= 2 && memory <= 2), quick = weak || touch || cores <= 4 || memory <= 4 || SMALL.test(gpu) || BUILT_IN.test(gpu);
  return { laptop: !weak && !touch && BUILT_IN.test(gpu), quick, weak, lamps: weak ? 2 : quick ? 4 : 7, shadow: weak ? 0 : quick ? 1024 : 2048, pixels: weak ? 0.5e6 : quick ? 1.6e6 : 9e6, dpr: weak ? 1 : quick ? 1.4 : 2 };
}
/** Graphics that are a part of the processor and share its memory: laptops. New ones, too, have trouble with everything a real card draws. The big Intel Arc cards have a letter before their number. */
const BUILT_IN = /intel(?!.*arc.*\b[ab]\d{3})|radeon(\(tm\))? (\d{3}m |vega \d+ )?graphics/i;

export const isSoft = (gpu: string) => SOFT.test(gpu);
/** The name of the graphics card, or '' when the browser keeps it to itself. */
export function gpuName(gl: WebGLRenderingContext | WebGL2RenderingContext) {
  try { const x = gl.getExtension('WEBGL_debug_renderer_info'); return String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? ''); } catch { return ''; }
}
