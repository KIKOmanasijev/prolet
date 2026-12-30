import * as THREE from 'three';
import { Rig } from '../src/three/pose.js';

/** A body with the bones the models have, arms hanging a little out. */
export function body() {
  const root = new THREE.Bone(), at: Record<string, [string, number, number, number]> = { pelvis: ['Root', 0, 0.949, 0], spine_01: ['pelvis', 0, 1.05, 0], spine_02: ['spine_01', 0, 1.2, 0], spine_03: ['spine_02', 0, 1.35, 0], neck_01: ['spine_03', 0, 1.5, 0.02], head: ['neck_01', 0, 1.61, 0.04] };
  for (const [n, s] of [['r', -1], ['l', 1]] as const) {
    Object.assign(at, { [`thigh_${n}`]: ['pelvis', s * 0.11, 0.949, 0], [`calf_${n}`]: [`thigh_${n}`, s * 0.11, 0.514, 0.02], [`foot_${n}`]: [`calf_${n}`, s * 0.11, 0.073, 0], [`ball_${n}`]: [`foot_${n}`, s * 0.11, 0.009, 0.13], [`clavicle_${n}`]: ['spine_03', s * 0.03, 1.42, 0], [`upperarm_${n}`]: [`clavicle_${n}`, s * 0.19, 1.41, 0], [`lowerarm_${n}`]: [`upperarm_${n}`, s * 0.36, 1.22, 0], [`hand_${n}`]: [`lowerarm_${n}`, s * 0.5, 1.09, 0.18] });
    for (const [i, f] of ['index', 'middle', 'ring', 'pinky'].entries()) at[`${f}_01_${n}`] = [`hand_${n}`, s * (0.55 - i * 0.004), 1.04 - i * 0.008, 0.26 - i * 0.02];
  }
  const b: Record<string, THREE.Bone> = { Root: root }; root.name = 'Root';
  for (const [n, [p, x, y, z]] of Object.entries(at)) { const o = (b[n] = new THREE.Bone()), q = p === 'Root' ? [0, 0, 0] : at[p].slice(1) as number[]; o.name = n; o.position.set(x - q[0], y - q[1], z - q[2]); b[p].add(o); }
  const holder = new THREE.Group(); holder.add(root); const rig = new Rig(holder), P = (n: string) => b[n].getWorldPosition(new THREE.Vector3());
  return { rig, P, b, show: (p: Parameters<Rig['apply']>[0]) => { rig.apply(p); holder.updateMatrixWorld(true); } };
}
