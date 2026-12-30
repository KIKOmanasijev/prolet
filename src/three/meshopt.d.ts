declare module 'three/addons/libs/meshopt_simplifier.module.js' {
  type Flag = 'LockBorder' | 'Sparse' | 'ErrorAbsolute' | 'Prune' | 'Regularize' | 'Permissive';
  export const MeshoptSimplifier: {
    ready: Promise<void>;
    simplify(index: Uint32Array, pos: Float32Array, stride: number, target: number, error: number, flags?: Flag[]): [Uint32Array, number];
    simplifyWithAttributes(index: Uint32Array, pos: Float32Array, stride: number, attr: Float32Array, attrStride: number, weights: number[], lock: Uint8Array | null, target: number, error: number, flags?: Flag[]): [Uint32Array, number];
  };
}
