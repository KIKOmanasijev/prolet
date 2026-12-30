import { expect, test } from 'vitest';
import { dayOf, momentOf, weekOf } from '../shared/clock.js';
import { fullOf } from '../shared/health.js';
import { chapterOf, LEVELS, levelOf, LIVE, nextOpens, OPENS, pictureOf, TITLES, titleOf, toNext } from '../shared/levels.js';

test('120 levels, each harder than the one before, and nobody of today changes theirs', () => {
  expect(LEVELS).toHaveLength(120); for (const [i, xp] of [[9, 4000], [19, 22_000], [33, 59_500], [49, 119_850], [79, 283_400], [99, 428_950], [119, 603_650]]) expect(LEVELS[i]).toBe(xp);
  LEVELS.forEach((xp, i) => { if (i) expect(xp).toBeGreaterThan(LEVELS[i - 1]); });
  const old = [0, 50, 130, 250, 400, 700, 1100, 1700, 2600, 4000]; for (let xp = 0; xp <= 4000; xp += 7) expect(levelOf(xp)).toBe(old.filter((n) => xp >= n).length);
  expect(levelOf(1e9)).toBe(120); expect(toNext(1e9)).toBe(1);
});
test('health and blows stop growing at the tenth, badges and titles go on', () => {
  expect(fullOf(120, 0)).toBe(fullOf(10, 0)); expect(titleOf(10)).toBe(TITLES[9]); expect(titleOf(11)).toBe('Своја тезга'); expect(titleOf(120)).toBe('Легенда на Кочани');
  for (let l = 1; l <= 120; l++) { expect(pictureOf(l)).toBeGreaterThanOrEqual(1); expect(pictureOf(l)).toBeLessThanOrEqual(10); expect(chapterOf(l)).toBe(Math.ceil(l / 10)); }
});
test('every level opens something, and only what is there is shown', () => {
  expect(OPENS).toHaveLength(120); OPENS.forEach((o, i) => { expect(o.level).toBe(i + 1); expect(o.text).toMatch(/^[\u0400-\u04ff\d ,.„“]+$/); });
  for (let l = 1; l < 120; l++) for (const o of nextOpens(l, 3)) { expect(o.level).toBeGreaterThan(l); const row = OPENS[o.level - 1]; if (o.text === row.text) expect(LIVE.has(row.release)).toBe(true); else expect(o.text).toMatch(/^Ново поглавје/); }
  expect(nextOpens(4, 3).map((o) => o.level)).toEqual([5, 11, 18]); expect(nextOpens(120, 3)).toEqual([]);
});
test('the day in town: as before in winter, and at midnight in summer, too', () => {
  for (let i = 0; i < 100; i++) { const t = Date.UTC(2026, 10, 2) + i * 86_400_000 * 1.13; expect(dayOf(t)).toBe(Math.floor((t + 3_600_000) / 86_400_000)); }
  const night = Date.UTC(2027, 6, 14, 22); expect(dayOf(night)).toBe(dayOf(night - 1) + 1); expect(dayOf(night - 1)).toBe(dayOf(night - 3_600_000));
  const monday = dayOf(Date.UTC(2026, 11, 28, 12)); expect(weekOf(monday)).toBe(weekOf(monday - 1) + 1); expect(weekOf(monday + 6)).toBe(weekOf(monday));
  expect(momentOf(dayOf(Date.UTC(2027, 0, 5, 12)), 5)).toBe(Date.UTC(2027, 0, 5, 4)); expect(momentOf(dayOf(Date.UTC(2027, 6, 5, 12)), 5)).toBe(Date.UTC(2027, 6, 5, 3));
});
