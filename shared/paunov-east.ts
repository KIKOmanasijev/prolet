/** Metres east and south of Prolet. Existing road centreline, © OpenStreetMap contributors, ODbL. */
import type { Pt } from './world.js';
export const E1: Pt[] = [[1004, 105.6], [1018, 108], [1087, 117], [1167, 127], [1246, 138], [1334, 149], [1388, 157]];

/** The same origin and scale as art/around.ts. Survey camera positions can be in either carriageway. */
export function station(path: Pt[], lat: number, lon: number) {
  const x = (lon - 22.4124427) * 111320 * Math.cos(41.916 * Math.PI / 180) - 12;
  const y = (41.9164899 - lat) * 111195 - 127;
  let run = 0, best = Infinity, s = 0;
  for (let i = 1; i < path.length; i++) {
    const [a,b] = path[i-1], dx = path[i][0]-a, dy = path[i][1]-b, l = Math.hypot(dx,dy);
    const t = Math.max(0, Math.min(1, ((x-a)*dx + (y-b)*dy)/(l*l)));
    const d = Math.hypot(x-a-t*dx, y-b-t*dy);
    if (d < best) { best = d; s = run+t*l; }
    run += l;
  }
  return s;
}
export const MAK = { from: station(E1,41.9141915,22.4271576), to: station(E1,41.9140445,22.4280686), wall: -12, height: 2.16 };

/** Relative coordinates on the two legs beside the forecourt. Positive across is south.
 * Used at map build time only. The small bend is joined on its angle bisector. */
const bend = E1.slice(1,5).reduce((s,[x,y],i)=>s+Math.hypot(x-E1[i][0],y-E1[i][1]),0);
export function makLocal(x: number, y: number) {
  const dx = x-E1[4][0], dy = y-E1[4][1];
  const j = dx*(E1[5][0]-E1[3][0]) + dy*(E1[5][1]-E1[3][1]) < 0 ? 3 : 4;
  const u = E1[j+1][0]-E1[j][0], v = E1[j+1][1]-E1[j][1], l = Math.hypot(u,v);
  return { s: bend+(dx*u+dy*v)/l, across: (dy*u-dx*v)/l };
}

// Ways 37879870 and 35805692. Only use the final node to project the last camera.
const road: Pt[] = [[2135.3,183.2],[2171.8,163.6],[2243.9,119.9],[2348,57],[2383.3,34.6],[2400.9,21.2],[2412.6,9.3]];
const [a,b] = road.slice(-2), run = road.slice(1,-1).reduce((s,[x,y],i)=>s+Math.hypot(x-road[i][0],y-road[i][1]),0);
const t = (station(road,41.91525,22.44162)-run)/Math.hypot(b[0]-a[0],b[1]-a[1]);
export const EAST: Pt[] = [...road.slice(0,-1), [a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]];
// June 2026. These are camera positions on the road, not building centres.
// The paired views at the farm track place the carport beyond the vineyard.
// The house is still west of the orchard view, seen looking back across it.
export const APPROACH = station(EAST,41.9143023,22.4397563);
export const TRACK = station(EAST,41.9144477,22.4400779) + 1.7;
export const ORCHARD = station(EAST,41.91473,22.4407);
export const PEACH = TRACK + 36;
