import { expect, test } from 'vitest';
import { CHANGELOG } from '../src/changelog.js';
import pkg from '../package.json' with { type: 'json' };

test('this version is in the changelog players read, the newest first', () => {
  expect(CHANGELOG[0].v, 'add what is new for players to src/changelog.ts, see CLAUDE.md').toBe(pkg.version);
  const n = (v: string) => v.split('.').reduce((s, x) => s * 1000 + Number(x), 0);
  CHANGELOG.forEach((r, i) => { if (i) expect(n(r.v)).toBeLessThan(n(CHANGELOG[i - 1].v)); expect(r.date).toMatch(/^\d{4}-\d\d-\d\d$/); });
});
test('it is short, for players, and gives nothing away', () => {
  const never = /@|https?:|www\.|\d{6,}|\.(ts|js|json|md|py)\b|[\w-]+\/[\w-]+\.|`|\b(claude|anthropic|ai|prompt|agent|github|git|commit|branch|merge|deploy\w*|server|database|token|key|secret|password|api|e-?mail|bug|exploit|cheat\w*|maintainers?|ivan\w*|kiko\w*|hristijan|emil\w*|nikola)\b/i;
  for (const r of CHANGELOG) {
    expect(r.news.length).toBeGreaterThan(0); expect(r.news.length).toBeLessThanOrEqual(5); expect(r.title.length).toBeLessThanOrEqual(40);
    for (const s of [r.title, ...r.news]) { expect(s).not.toMatch(never); expect(s.length, s).toBeLessThanOrEqual(110); }
  }
});
