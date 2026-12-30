/** Works out simpler shapes beside the page, see lean.ts. */
import { MeshoptSimplifier as M } from 'three/addons/libs/meshopt_simplifier.module.js';
import { heightAt } from '../../shared/heights.js';
import { simpler, type Job } from './lean-shape.js';

self.onmessage = async (e: MessageEvent<Job>) => {
  await M.ready; const r = simpler(M, e.data, heightAt);
  self.postMessage({ id: e.data.id, ...r }, { transfer: [r.index.buffer] });
};
