/** Two phones talk: does the voice leave through the mixer (the loudspeaker), louder than it came? npx tsx scripts/phone-voice-e2e.ts <url> */
import { chromium } from 'playwright-core';
import { MAP } from '../shared/protocol.js';
import { OX, OY } from '../shared/world.js';
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
let bad = 0; const check = (ok: boolean, what: string) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
async function phone(name: string, x: number) {
  const page = await (await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, permissions: ['microphone'] })).newPage(); page.on('pageerror', (e) => check(false, `${name}: ${e.message}`));
  const me = { map: MAP, x: OX + x, y: OY - 8, dir: 3, table: null, seat: null, drink: null, laptop: false, bank: false, wantMic: true };
  // Everything that goes to the speakers is measured on its way; an iPhone's audio session is only written down
  // Chrome's own test microphone beeps as loud as can be; this one is as loud as somebody who talks
  await page.addInitScript(`navigator.mediaDevices.getUserMedia = async () => { const c = new AudioContext(), o = c.createOscillator(), g = c.createGain(), d = c.createMediaStreamDestination(); o.frequency.value = 300; g.gain.value = 0.08; o.connect(g).connect(d); o.start(); return d.stream; };
    window.kinds = []; Object.defineProperty(navigator, 'audioSession', { value: { set type(t) { kinds.push(t); } } });
    { const was = AudioNode.prototype.connect; window.ears = []; AudioNode.prototype.connect = function (to, ...r) { if (to instanceof AudioDestinationNode && this instanceof DynamicsCompressorNode) { const a = this.context.createAnalyser(); a.fftSize = 8192; was.call(this, a); ears.push(a); } if (to instanceof GainNode && this instanceof MediaStreamAudioSourceNode) { const a = this.context.createAnalyser(); a.fftSize = 8192; was.call(this, a); (window.came ??= []).push(a); } return was.call(this, to, ...r); }; }
    localStorage.setItem('prolet', ${JSON.stringify(JSON.stringify({ name, view: 'map', look: [1, 0, 0, 0, 1, 1, 0, 0], music: false }))}); sessionStorage.setItem('prolet-resume', JSON.stringify({ at: Date.now(), me: ${JSON.stringify(me)} }));`);
  await page.goto(process.argv[2]); await page.waitForSelector('#hud:not([hidden])'); await page.touchscreen.tap(420, 300); return page;
}
const [, b] = await Promise.all([phone('Ana', 14), phone('Boris', 15.5)]);
const loud = (list: string) => b.evaluate(`(async () => { let most = 0, peak = 0; for (let i = 0; i < 25; i++) { for (const n of window.${list} ?? []) { const d = new Float32Array(8192); n.getFloatTimeDomainData(d); most = Math.max(most, Math.sqrt(d.reduce((s, v) => s + v * v, 0) / 8192)); peak = Math.max(peak, ...d.map(Math.abs)); } await new Promise((r) => setTimeout(r, 100)); } return [most, peak]; })()`) as Promise<[number, number]>;
await b.waitForFunction(() => document.querySelectorAll('audio').length > 0, undefined, { timeout: 20_000 }); await b.waitForTimeout(2500);
const [out, came] = await Promise.all([loud('ears'), loud('came')]);
console.log('     came in at', came.map((v) => v.toFixed(3)).join(' peak '), ', leaves at', out.map((v) => v.toFixed(3)).join(' peak '));
check(out[0] > came[0] * 1.5, 'a voice leaves louder than it came'); check(out[1] <= 1, 'and does not crackle');
check(await b.evaluate(() => [...document.querySelectorAll('audio')].every((e) => e.muted || !e.srcObject)), 'not a second time out of the quiet one');
check((await b.evaluate('kinds.at(-1)')) === 'play-and-record', 'a call over the loudspeaker while the microphone is on');
const mic = async () => { await b.tap('#talk'); await b.waitForTimeout(300); if (await b.isVisible('#v-mic')) await b.tap('#v-mic'); await b.waitForTimeout(900); };
await mic(); check((await b.evaluate('kinds.at(-1)')) === 'playback', 'switching the microphone off closes it, and the phone plays at full volume');
check((await loud('ears'))[0] > came[0] * 1.5, 'the others are still heard'); await mic(); check((await b.evaluate('kinds.at(-1)')) === 'play-and-record', 'and back on');
console.log(bad ? `PROBLEMS: ${bad}` : 'all good'); await browser.close(); process.exit(bad ? 1 : 0);
