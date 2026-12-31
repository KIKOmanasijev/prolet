import * as THREE from 'three';
import { expect, test } from 'vitest';
import { FRONT } from '../shared/walk.js';
import { OX, OY } from '../shared/world.js';
import { heightAt } from '../shared/heights.js';
import { Drawn } from '../src/three/drawn.js';
import { Lens } from '../src/three/lens.js';
import { lookingGlass, mirrorLight } from '../src/three/lookingglass.js';

test('a sprint cannot cross the terrace rail, and the entrance stays open', () => {
  const root = new THREE.Group(), z = OY + FRONT.z;
  for (const [a,b] of FRONT.panels) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(b-a,1.1,.08),new THREE.MeshBasicMaterial());
    rail.position.set(OX+(a+b)/2,.55,z);
    root.add(rail);
  }
  root.updateMatrixWorld(true);
  const d = new Drawn(()=>[root]);
  for(let i=0;i<200 && !d.ready;i++) d.tend(OX+13,z,50);
  const cross = (x:number, sign:number) => d.step(x+OX,z-.35*sign,x+OX,z+.35*sign,heightAt,()=>true);
  for(const sign of [-1,1]) {
    expect((cross(12,sign).y-z)*sign).toBeLessThan(-.17);
    expect(cross(15,sign).y).toBeCloseTo(z+.35*sign);
  }
});

test('mirror uses the same target class as the main view in either colour pipeline', () => {
  try {
    for(const hdr of [true,false]) {
      mirrorLight(hdr);
      const t = new Lens({} as THREE.WebGLRenderer,new THREE.DepthTexture(4,4),hdr).town;
      const m = lookingGlass(new THREE.PlaneGeometry(1,1),64,64).getRenderTarget();
      expect(m.texture.type).toBe(t.texture.type);
      expect(m.texture.colorSpace).toBe(t.texture.colorSpace);
      expect(m.samples).toBe(t.samples);
    }
  } finally { mirrorLight(false); }
});

import { pad, bottle } from '../src/three/joinery.js';
import { Shape } from '../src/three/shape.js';

test('padded seats and bottle profiles remain valid for the room mesh batches', () => {
  const seat = new Shape();
  pad(seat, '#774455', 0, .7, 0, .4, .78, .4);
  for (const shape of [seat, ...Array.from({length:5}, (_,i)=>bottle(.3,.04,'#465326',i))]) {
    const n = shape.pos.length / 3;
    expect(n).toBeGreaterThan(24);
    expect(shape.uv.length).toBe(2*n);
    expect(shape.nor.length).toBe(3*n);
    expect(shape.col.length).toBe(3*n);
    expect([...shape.uv,...shape.pos,...shape.nor].every(Number.isFinite)).toBe(true);
    expect(shape.index.every(i=>Number.isInteger(i) && i>=0 && i<n)).toBe(true);
  }
});

test('bloom uses contiguous bilinear taps for both axes and both colour pipelines', () => {
  for (const hdr of [false,true]) {
    const steps: number[]=[];
    let target: THREE.WebGLRenderTarget | null=null;
    const renderer={
      toneMappingExposure:1,
      setRenderTarget(t:THREE.WebGLRenderTarget|null) { target=t; },
      render(scene:THREE.Scene) {
        const material=(scene.children[0] as THREE.Mesh | undefined)?.material as THREE.ShaderMaterial | undefined;
        const u=material?.uniforms;
        if(!target || !u?.dir || !material?.fragmentShader.includes('3.231')) return;
        const {x,y}=u.dir.value;
        steps.push(Math.hypot(x*target.width,y*target.height));
      },
    };
    const lens=new Lens(renderer as unknown as THREE.WebGLRenderer,new THREE.DepthTexture(4,4),hdr);
    lens.size(1919,1079);
    lens.draw(new THREE.Scene(),new THREE.PerspectiveCamera(),1,10,0);
    expect(steps.slice(-4).map(n=>Math.round(n*1000))).toEqual([1000,1000,1000,1000]);
  }
});
