import { expect, test } from 'vitest';
import { buildWorld, idx, OX, OY, T, blocked, type Pt } from '../shared/world.js';
import { F, along, E1, E2, lengthOf, SOUTHWARD, NORTHWARD, peachCar, RINGS } from '../shared/south.js';
import { MAK, TRACK, PEACH, ORCHARD } from '../shared/paunov-east.js';
import { heightAt } from '../shared/heights.js';
import { crashes, parkedCars, GT, REACH, drive, roll, door } from '../shared/cars.js';

const world = buildWorld(), cars = parkedCars();
test('both directions remain asphalt and clear for a car through the eastern survey', () => {
  function check(x: number, y: number, a: number) {
    x += OX; y += OY;
    if (world.tiles[idx(Math.floor(x),Math.floor(y))] !== T.Road || crashes(world,cars,-1,x,y,a))
      throw Error('Obstruction at ' + [x-OX,y-OY]);
    return heightAt(x,y);
  }
  for (const [p,from,o] of [[E1,MAK.from,3],[E1,MAK.from,-3],[E2,0,-3],[E2,0,3],
    [SOUTHWARD,0,0],[NORTHWARD,0,0],[F,0,1.6],[F,0,-1.6]] as [Pt[],number,number][]) {
    let last: number | undefined;
    for (let i=from; i<lengthOf(p)+1; i++) {
      const {x,y,ux,uy}=along(p,Math.min(i,lengthOf(p)),o);
      const h=check(x,y,Math.atan2(ux,-uy));
      if (last !== undefined && Math.abs(h-last)>.18) throw Error('Grade at '+[x,y,last,h]);
      last=h;
    }
  }
  const [x,y,r,R]=RINGS[4];
  for(let a=0;a<2*Math.PI;a+=.08) check(x+Math.cos(a)*(r+R)/2,y+Math.sin(a)*(r+R)/2,a);
});

test('the peach house has its own accessible 408 GT with a clear exit to the road', () => {
  const c={...cars.find(c=>Math.hypot(c.x-OX-peachCar.x,c.y-OY-peachCar.y)<.1)!};
  expect(c.color).toBe(GT);
  const d=door(world,c,cars,0);
  expect(Math.hypot(d.x-c.x,d.y-c.y)).toBeLessThan(REACH);
  expect(blocked(world,d.x,d.y)).toBe(false);
  for(let i=0;i<180 && world.tiles[idx(Math.floor(c.x),Math.floor(c.y))]!==T.Road;i++) {
    const before = c.a;
    drive(c,1/60,1,0,false);
    expect(roll(world,cars,c,1/60,before)).toBe(0);
    expect(crashes(world,cars,c.id,c.x,c.y,c.a)).toBe(false);
  }
  expect(world.tiles[idx(Math.floor(c.x),Math.floor(c.y))]).toBe(T.Road);
});

test('the two neighbours flank a separate open farm drive before the Peugeot', () => {
  const tile = (s: number, offset: number) => {
    const {x,y} = along(F,s,offset);
    return world.tiles[idx(Math.floor(x+OX),Math.floor(y+OY))];
  };
  expect(tile(TRACK-9,-37)).toBe(T.Building);
  expect(tile(TRACK+9,-35)).toBe(T.Building);
  expect(tile(PEACH,-20)).toBe(T.Building);
  expect(tile(ORCHARD,17)).toBe(T.Grass);
  expect(tile(TRACK+12,-13)).toBe(T.Grass);
  for(let o=-4;o>=-32;o-=.5) {
    const {x,y,ux,uy}=along(F,TRACK,o);
    expect(crashes(world,cars,-1,x+OX,y+OY,Math.atan2(uy,ux)), 'track offset '+o).toBe(false);
  }
});
