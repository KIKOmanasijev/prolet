/** How much this device can take. Looks at the graphics card first, then at the rest. */
export interface Quality {
  /** fewer, smaller things: phones and small computers */ quick: boolean;
  /** hardly a graphics card at all */ weak: boolean;
  /** lamps that really shine at once */ lamps: number;
  /** pixels of the shadow map; 0 for none */ shadow: number;
  /** most pixels drawn per frame (good cards sharpen them up to the page, see lens.ts), and per pixel of the page */ pixels: number; dpr: number;
}
/** What a phone draws. `auto` takes the one the phone seems to be good for, and goes down by itself when it is too slow. */
export type Level = 'light' | 'middle' | 'high'; export type Wish = Level | 'auto';
export interface Look { /** metres one sees houses; Infinity for the whole town */ far: number; /** most pixels per frame */ pixels: number; dpr: number; /** the shadows are drawn anew every so many times they could be; 0 for none */ shade: number; /** how much rougher far shapes may be */ rough: number; /** the share of people drawn in full */ folk: number }
export const LOOKS: Record<Level, Look> = {
  light: { far: 85, pixels: 0.6e6, dpr: 1, shade: 0, rough: 3, folk: 0.4 },
  middle: { far: 130, pixels: 1.1e6, dpr: 1.3, shade: 3, rough: 1.8, folk: 0.7 },
  high: { far: Infinity, pixels: 9e6, dpr: 9, shade: 1, rough: 1, folk: 1 }, // as much as the device is judged to take
};
export const LEVELS: Level[] = ['light', 'middle', 'high'];
/** The level a device starts with, before it has shown what it can do. */
export const starts = (q: Quality, gpu: string, cores: number, memory: number, touch: boolean): Level => (q.weak || (touch && (cores <= 4 && memory <= 4 && !/apple/i.test(gpu) || memory <= 3 || SMALL.test(gpu))) ? 'light' : touch ? 'middle' : 'high');
const SOFT = /swiftshader|llvmpipe|softpipe|software|basic render/i;
/** Old or tiny graphics: Intel before Iris Xe, small Mali, Adreno and PowerVR, first Radeon and GeForce chips. */
const SMALL = /(intel.*(hd|uhd) graphics|gma |mali-(4|t\d|g[357]\d\b)|adreno.*\b[2-5]\d\d\b|adreno.*\b61\d\b|powervr|videocore|geforce (gt |[6-9]\d\d\d|3\d0m)|radeon (hd|r[2-5]\b))/i;

export function judge(gpu: string, cores: number, memory: number, touch: boolean): Quality {
  const weak = SOFT.test(gpu) || (cores <= 2 && memory <= 2), quick = weak || touch || cores <= 4 || memory <= 4 || SMALL.test(gpu);
  return { quick, weak, lamps: weak ? 2 : quick ? 4 : 7, shadow: weak ? 0 : quick ? 1024 : 2048, pixels: weak ? 0.5e6 : quick ? 1.6e6 : 2.8e6, dpr: weak ? 1 : quick ? 1.4 : 2 };
}
export const isSoft = (gpu: string) => SOFT.test(gpu);
/** The name of the graphics card, or '' when the browser keeps it to itself. */
export function gpuName(gl: WebGLRenderingContext | WebGL2RenderingContext) {
  try { const x = gl.getExtension('WEBGL_debug_renderer_info'); return String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? ''); } catch { return ''; }
}
