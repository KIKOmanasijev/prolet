import { expect, test } from 'vitest';
import { Impact, Walls, stumblePose } from '../src/three/contact.js';

test('stone cap keeps the player clear from either side, including a boosted step', () => {
  const walls = new Walls();
  walls.add(8, 0, 8, 20, 0.46);
  expect(walls.slide(7.4, 5, 8.1, 5).x).toBeCloseTo(7.45);
  expect(walls.slide(8.6, 5, 8.4, 5).x).toBeCloseTo(8.55);
  expect(walls.slide(7.9, 5, 7.95, 5).x).toBeCloseTo(7.45);
});

test('a glancing hit slides, and the path past the end stays open', () => {
  const walls = new Walls();
  walls.add(0, 8, 10, 8, 0.5);
  const p = walls.slide(4, 7.4, 4.2, 7.6);
  expect(p.x).toBeCloseTo(4.2);
  expect(p.y).toBeCloseTo(7.43);
  expect(walls.slide(11, 7.9, 11, 8.1).y).toBe(8.1);
});

test('contact gives one short recoil until the player pulls away', () => {
  const bump = new Impact();
  bump.hit(0, 7);
  expect(bump.recoil(90)).toBeGreaterThan(0.9);
  for (let t = 50; t <= 600; t += 50) bump.hit(t, 7);
  expect(bump.recoil(650)).toBe(0);
  bump.hit(900, 2);
  expect(bump.recoil(990)).toBeGreaterThan(0);
  expect(bump.recoil(1160)).toBe(0);
});

test('only a fast, direct sprint triggers a stumble, even late in the frame', () => {
  const hit = new Impact();
  hit.contact(0, 7, 0, 0.2, 0, true);
  expect(hit.stumble(140)?.dip).toBeGreaterThan(0.7);
  expect(hit.recoil(90)).toBe(0);
  for (const [vx, vy, running] of [[2.2, 0, false], [4, 0, true], [5, 7, true], [7, 0, false]] as const) {
    const bump = new Impact();
    bump.contact(0, vx, vy, vx, 0, running);
    expect(bump.stumble(140)).toBeUndefined();
    expect(bump.recoil(90)).toBeGreaterThan(0);
  }
});

test('holding forward never repeats a stumble, and cancellation clears the pose', () => {
  const hit = new Impact();
  for (let t = 0; t <= 1200; t += 50) hit.contact(t, 0, 14, 0, 14, true);
  expect(hit.stumble(1300)).toBeUndefined();
  hit.contact(1500, 0, 7, 0, 7, true);
  expect(hit.stumble(1650)).toBeDefined();
  hit.cancel();
  expect(hit.stumble(1650)).toBeUndefined();
  expect(hit.recoil(1650)).toBe(0);
});

test('one foot stays planted through a turn, the other steps back and recovers', () => {
  const hit = new Impact();
  hit.contact(0, 0, 7, 0, 7, true);
  const pose: Parameters<typeof stumblePose>[0] = {
    hip: 0.82, feet: [[0.1, 0, 0, 0], [0.1, 0, 0, 0]], arms: [{ swing: [0, 0] }, { swing: [0, 0] }],
  };
  const first = stumblePose(pose, hit.stumble(120)!, 0);
  expect(first.hip).toBeLessThan(pose.hip);
  expect(first.feet[0][2]).toBeGreaterThan(0);
  expect(first.feet[0][1]).toBeLessThan(0);
  expect(first.feet[1]).toEqual(pose.feet[1]);
  expect(stumblePose(pose, hit.stumble(280)!, Math.PI / 2).feet[1]).toEqual(pose.feet[1]);
  expect(pose.feet[0][2]).toBe(0);
  expect(hit.stumble(600)).toBeUndefined();
});
