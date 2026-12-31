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

/** How many of its pixels the picture is drawn with: fewer when that makes it faster, and only then. A phone that saves its battery shows 30 pictures a second however little there is to draw. */
export class Pacer {
  /** least: with fewer pixels than this nobody can make out anything any more. */
  constructor(readonly least = 0.55) {}
  quality = 1; private from = 0; private start = 1; private tries = 0; private idle = 0; private top = 1; private rest = 0;
  /** Fewer pixels were of no use a while ago. */ get futile() { return this.idle > 0; }
  /** mean: milliseconds a picture took; late: that was too long; gpu: what the graphics card says it needs, 0 when it says nothing. */
  step(mean: number, late: boolean, gpu: number) {
    if (this.idle > 0) this.idle--; if (this.rest > 0 && !--this.rest) this.top = 1; const heavy = gpu > 12.5;
    if (heavy || (late && !this.idle)) {
      if (!this.tries) { this.from = mean; this.start = this.quality; }
      if (!heavy && this.tries >= 3 && mean > this.from * 0.92) { this.quality = this.start; this.tries = 0; this.idle = 40; return; }
      if (this.quality <= this.least) return; this.tries++; this.quality = Math.max(this.least, this.quality * (mean > 60 ? 0.7 : 0.88)); this.top = Math.min(1, this.quality * 1.04); this.rest = 40; // and not straight up again
    } else if (!late) { this.tries = 0; if (gpu < 8 && this.quality < this.top) this.quality = Math.min(this.top, this.quality * 1.06); }
  }
  again() { this.quality = this.top = 1; this.tries = this.idle = this.rest = 0; }
}
const SOFT = /swiftshader|llvmpipe|softpipe|software|basic render/i;
/** Old or tiny graphics: Intel before Iris Xe, small Mali, Adreno and PowerVR, first Radeon and GeForce chips. */
const SMALL = /(intel.*(hd|uhd) graphics|gma |mali-(4|t\d|g[357]\d\b)|adreno.*\b[2-5]\d\d\b|adreno.*\b61\d\b|powervr|videocore|geforce (gt |[6-9]\d\d\d|3\d0m)|radeon (hd|r[2-5]\b))/i;

export function judge(gpu: string, cores: number, memory: number, touch: boolean): Quality {
  const weak = SOFT.test(gpu) || (cores <= 2 && memory <= 2), quick = weak || touch || cores <= 4 || memory <= 4 || SMALL.test(gpu) || BUILT_IN.test(gpu);
  return { laptop: !weak && !touch && BUILT_IN.test(gpu), quick, weak, lamps: weak ? 2 : quick ? 4 : 7, shadow: weak ? 0 : quick ? 1024 : 2048, pixels: weak ? 0.5e6 : quick ? 1.6e6 : 2.8e6, dpr: weak ? 1 : quick ? 1.4 : 2 };
}
/** Graphics that are a part of the processor and share its memory: laptops. New ones, too, have trouble with everything a real card draws. The big Intel Arc cards have a letter before their number. */
const BUILT_IN = /intel(?!.*arc.*\b[ab]\d{3})|radeon(\(tm\))? (\d{3}m |vega \d+ )?graphics/i;

export const isSoft = (gpu: string) => SOFT.test(gpu);
/** The name of the graphics card, or '' when the browser keeps it to itself. */
export function gpuName(gl: WebGLRenderingContext | WebGL2RenderingContext) {
  try { const x = gl.getExtension('WEBGL_debug_renderer_info'); return String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? ''); } catch { return ''; }
}
