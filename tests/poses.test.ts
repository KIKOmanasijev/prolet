import { expect, test } from 'vitest';
import { PEOPLE } from '../src/art.js';
import { cell, type AnimName } from '../src/sprites.js';

test('there is a picture for every move, with an apron and without', () => {
  const all: AnimName[] = ['idle', 'walk', 'run', 'sit', 'sip', 'talk', 'type', 'lower', 'trayidle', 'traywalk', 'reach', 'work', 'wipe'];
  for (const set of ['guest', 'staff'] as const) for (const anim of all) for (let heading = 0; heading < 8; heading++) for (const frame of [0, 7]) expect(PEOPLE[set].hands[cell(set, anim, heading, frame)], `${set} ${anim} ${heading}`).toBeDefined();
  expect(cell('staff', 'run', 2, 3)).toBe(cell('staff', 'walk', 2, 3));
});
