import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

// iOS closes an app whose page goes into full screen: the page is the view of the only controller and must not move
it('the app never asks for full screen', () => {
  const main = read('src/main.ts');
  expect(main.match(/requestFullscreen/g)).toHaveLength(1);
  expect(main).toMatch(/async function wide\(\) \{\s+if \(!touch \|\| APP\) return;/);
  const shell = read('ios/App/App/CapacitorView.swift');
  expect(shell).toContain('isElementFullscreenEnabled = false');
  expect(shell).toMatch(/makeUIViewController[^}]+TownViewController\(\)/);
});
