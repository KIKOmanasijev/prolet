/** What makes Дедо Мраз out of a big man in red: fur on the coat, a belt with a buckle, boots, and a long white beard. */
import * as THREE from 'three';
import type { Rig } from './pose.js';
import { Shape } from './shape.js';

/** Paints the coat or the trousers by where each point is on the body, in metres before anything moved. */
export function festive(base: THREE.MeshStandardMaterial, what: 'shirt' | 'pants', to: THREE.Matrix4, rig: Rig) {
  const m = base.clone(), [, , hr, , , hl] = rig.arms, skull = rig.skull.clone(); m.color.set('#a81822');
  m.onBeforeCompile = (q, r) => {
    base.onBeforeCompile(q, r); Object.assign(q.uniforms, { metres: { value: to.clone() }, skull: { value: skull }, handR: { value: hr.clone() }, handL: { value: hl.clone() } });
    q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 metres; varying vec3 vCloth;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCloth = (metres * vec4(position, 1.)).xyz;');
    const paint = what === 'pants' ? 'if (vCloth.y < .36) diffuseColor.rgb = vec3(.018); else if (vCloth.y < .41) diffuseColor.rgb = fur;' : `
  float arm = min(distance(vCloth, handR), distance(vCloth, handL)), down = skull.y - vCloth.y, side = abs(vCloth.x - skull.x); bool front = vCloth.z > skull.z;
  if (arm < .13) diffuseColor.rgb = fur;
  else if (side < .3 && down > .55 && down < .615) { bool buckle = front && side < .055, hole = side < .032 && down > .568 && down < .597; diffuseColor.rgb = buckle && !hole ? vec3(.72, .5, .12) : vec3(.016); }
  else if (front && side < .04) diffuseColor.rgb = fur;
  else if (side < .3 && down > .72) diffuseColor.rgb = fur;`;
    q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCloth; uniform vec3 skull, handR, handL;').replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n{ vec3 fur = vec3(.84, .82, .78); ${paint} }`);
  };
  m.customProgramCacheKey = () => `claus${what}`; return m;
}
/** Measured from the head, like everything that sits on it. */
export function whiskers() {
  const s = new Shape(), lock = (x: number, y: number, z: number, a: number, b: number, l: number) => s.lathe(x, y - l, z, [[0.004, 0], [a * 0.6, l * 0.3], [a, l * 0.62], [b, l * 0.9], [0.004, l]], 10);
  for (let row = 0; row < 4; row++) for (let k = -4 + (row >> 1); k <= 4 - (row >> 1); k++) { const u = k / 4; s.tint((k + row) % 2 ? '#f4f1ea' : '#e6e2d8'); lock(u * 0.078, 0.028 - row * 0.022 + Math.abs(u) * 0.05, 0.1 - u * u * 0.062 + row * 0.006, 0.026, 0.02, 0.1 + row * 0.035 - Math.abs(u) * 0.05); }
  s.tint('#fbf9f3'); for (const q of [-1, 1]) for (let k = 0; k < 4; k++) lock(q * (0.012 + k * 0.014), 0.052 - k * 0.006, 0.122 - k * 0.008, 0.013, 0.011, 0.036);
  return s.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
}
