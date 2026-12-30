import { expect, it, vi } from 'vitest';
vi.stubGlobal('navigator', { userAgent: '' }); vi.stubGlobal('window', {});
const { insideApp, phoneOf, stepsFor } = await import('../src/homescreen.js');
it('knows the phone and gives it its own steps', () => {
  const ios = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) Version/26.0 Mobile Safari/604.1', android = 'Mozilla/5.0 (Linux; Android 16; Pixel 9) Chrome/143.0 Mobile Safari/537.36', mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/26.0 Safari/605.1.15';
  expect([phoneOf(ios), phoneOf(android), phoneOf(mac), phoneOf(mac, 5)]).toEqual(['ios', 'android', null, 'ios']);
  expect(stepsFor(ios, 'ios').join()).toContain('Add to Home Screen'); expect(stepsFor(android, 'android').join()).toContain('Инсталирај'); expect(stepsFor(`${android} SamsungBrowser/28`, 'android').join()).toContain('Add page to');
  expect(insideApp(ios)).toBe(false); expect(insideApp(`${ios} Instagram 400`)).toBe(true); expect(stepsFor(`${ios} Instagram 400`, 'ios').join()).toContain('Safari');
});
