import { expect, it, vi } from 'vitest';
vi.stubGlobal('navigator', { userAgent: '' }); vi.stubGlobal('window', {});
const { differs, filmed, insideApp, phoneOf, stepsFor } = await import('../src/homescreen.js');
it('knows the phone and gives it its own steps', () => {
  const ios = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) Version/26.0 Mobile Safari/604.1', android = 'Mozilla/5.0 (Linux; Android 16; Pixel 9) Chrome/143.0 Mobile Safari/537.36', mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/26.0 Safari/605.1.15';
  expect([phoneOf(ios), phoneOf(android), phoneOf(mac), phoneOf(mac, 5)]).toEqual(['ios', 'android', null, 'ios']);
  expect(stepsFor(ios, 'ios').join()).toContain('Add to Home Screen'); expect(stepsFor(android, 'android').join()).toContain('Инсталирај'); expect(stepsFor(`${android} SamsungBrowser/28`, 'android').join()).toContain('Add page to');
  expect(insideApp(ios)).toBe(false); expect(insideApp(`${ios} Instagram 400`)).toBe(true); expect(stepsFor(`${ios} Instagram 400`, 'ios').join()).toContain('Safari');
});
it('says where a phone differs from the film', () => {
  const on = (v: string) => `Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 Version/${v} Mobile/15E148 Safari/604.1`;
  expect(differs(on('27.2'))).toBe(''); expect(differs(on('26.1'))).toContain('три точки'); expect(differs(on('18.5'))).toContain('во средината'); expect(differs(on('27.2').replace('Version/27.2', 'CriOS/143.0'))).toContain('до адресата');
  expect(filmed(on('27.2'), 'ios')).toBe(true); expect(filmed(`${on('27.2')} Instagram 400`, 'ios')).toBe(false); expect(filmed('Linux; Android 16; Chrome/143.0 Mobile', 'android')).toBe(true); expect(filmed('Linux; Android 16; SamsungBrowser/28 Chrome/143.0', 'android')).toBe(false);
});
