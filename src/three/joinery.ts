/** Local geometry stays in the existing room batches. UVs travel with a carried chair. */
import * as THREE from 'three';
import { rng } from '../../shared/world.js';
import { drawn } from './assets.js';
import { Shape } from './shape.js';

/** Rounded corners, rolled edge and a stitched welt below the crown. Metres. */
export function pad(s: Shape, tint: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) {
  const x = (x0+x1)/2, z = (z0+z1)/2, w = (x1-x0)/2, d = (z1-z0)/2;
  const colour = new THREE.Color(tint), radius = .038, steps = 3, count = 4*(steps+1);
  let previous = -1;
  const base = s.pos.length/3;
  const ring = (inset: number, y: number, angle: number, shade: number, side: boolean) => {
    const start = s.pos.length/3;
    for (let i=0; i<=count; i++) {
      const k = i%count, q = Math.floor(k/(steps+1));
      const a = (q+(k%(steps+1))/steps)*Math.PI/2, c = Math.cos(a), sn = Math.sin(a);
      const dx = (q===0 || q===3 ? 1 : -1)*(w-radius) + (radius-inset)*c;
      const dz = (q<2 ? 1 : -1)*(d-radius) + (radius-inset)*sn;
      const crumple = .0012*Math.sin(39*dx+23*dz);
      s.pos.push(x+dx, y+crumple, z+dz);
      s.nor.push(c*Math.cos(angle),Math.sin(angle),sn*Math.cos(angle));
      s.col.push(colour.r*shade, colour.g*shade, colour.b*shade);
      if (side) s.uv.push(((i===count?4:q)*.39 + (k%(steps+1))*.019)/.32, (y-y0)/.32);
      else s.uv.push(dx/.32,dz/.32);
      if (previous>=0 && i<count) {
        const p=previous+i, n=start+i;
        s.index.push(p,n,n+1,p,n+1,p+1);
      }
    }
    previous = start;
  };
  ring(.012,y0,-1.32,.48,true);
  ring(.002,y0+.009,-.42,.76,true);
  ring(.001,y1-.028,0,.93,true);
  ring(0,y1-.025,-.35,.6,true);
  ring(-.001,y1-.023,.15,1.22,true);
  ring(.001,y1-.021,.44,.66,true);
  previous = -1;
  ring(.001,y1-.021,.44,.66,false);
  ring(.006,y1-.012,.72,1,false);
  ring(.019,y1-.004,1.28,1,false);
  ring(.034,y1,1.55,1,false);
  const mid = s.pos.length/3;
  for (const [height,ny] of [[y1-.004,1],[y0,-1]]) {
    s.pos.push(x,height,z); s.col.push(colour.r,colour.g,colour.b);
    s.nor.push(0,ny,0); s.uv.push(0,0);
  }
  const bottom=base;
  for (let i=0;i<count;i++) s.index.push(mid,previous+i+1,previous+i,mid+1,bottom+i,bottom+i+1);
}

/** Pre-filtered warp, weft and tufts. R holds fibre brightness, GB their slope. */
export function upholstery() {
  const size = 256, random = rng(349), map = drawn(size,size,c=>{
    const im=c.createImageData(size,size);
    for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
      const k=4*(y*size+x), warp=((x>>2)+(y>>2))%2;
      const thread = (warp ? x : y)*Math.PI/2;
      const nap = 2*random()-1;
      im.data[k]=171+33*Math.cos(thread)+nap*24+13*Math.sin(x*.19635)*Math.cos(y*.09817);
      im.data[k+1]=128+nap*24+(warp ? Math.sin(thread)*38 : 0);
      im.data[k+2]=128+nap*18+(warp ? 0 : Math.sin(thread)*38);
      im.data[k+3]=255;
    }
    c.putImageData(im,0,0);
  },false);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  const m = new THREE.MeshStandardMaterial({map, normalMap:map, vertexColors:true, side:THREE.DoubleSide, roughness:.83});
  m.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <map_fragment>', `vec3 thread = texture2D(map,vMapUv).rgb;
        diffuseColor.rgb *= .18 + 1.22 * thread.r;`)
      .replace('#include <normal_fragment_maps>', `normal = normalize(normal + .31 * tbn * vec3(thread.gb-.5,0.));`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        float rim = 1. - saturate(dot(normal,normalize(vViewPosition)));
        reflectedLight.indirectDiffuse += sqrt(max(diffuseColor.rgb,vec3(0.))) * (.019 + .16*rim*rim*rim);`);
  };
  return m;
}

/** Broad return from the windows, plus the two rows of ceiling fixtures in the clear finish. */
export function polish(m: THREE.MeshStandardMaterial, strength: number) {
  m.onBeforeCompile = shader => {
    shader.uniforms.polishAmount = {value: strength};
    shader.fragmentShader = 'uniform float polishAmount;\n' + shader.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      vec3 eyeRay = normalize(vViewPosition);
      vec3 R = inverseTransformDirection(reflect(-eyeRay, normal), viewMatrix);
      float edge = 1. - saturate(dot(normal,eyeRay));
      float strip = smoothstep(.81,.99,abs(R.z)) * (1.-smoothstep(.22,.48,abs(R.y-.07)));
      float rail = smoothstep(.94,.998,abs(R.x)) * smoothstep(-.18,.36,R.y);
      float lamps = pow(max(0.,R.y),8.)*(.5+.5*cos(26.*R.x));
      vec3 light = vec3(.68,.78,.95)*strip + vec3(1.,.68,.39)*(lamps+rail);
      reflectedLight.indirectSpecular += polishAmount*(.08+.42*edge*edge)*light;
    `);
  };
  return m;
}
// One wrap for the five kinds of bottles. The middle band is paper, above and below it is glass.
export function bottles() {
  const wrap = drawn(512,512,c=>{
    c.fillStyle='#fff'; c.fillRect(0,0,512,512);
    c.textAlign='center'; c.textBaseline='middle';
    for(let j=0;j<5;j++) {
      c.save(); c.translate(0,j*100);
      const ink=['#572014','#233a25','#203857','#efe0b5','#642221'][j];
      c.fillStyle=['#ebdba4','#e2e2ce','#e9e8e3','#29262b','#eee9d6'][j];
      c.fillRect(0,0,512,100);
      for(let x=64;x<512;x+=128) {
        c.strokeStyle=ink; c.lineWidth=2; c.strokeRect(x-59,6,118,88);
        c.strokeStyle='#b49a55'; c.lineWidth=1.5; c.strokeRect(x-56,9,112,82);
        c.fillStyle=ink; c.beginPath(); c.arc(x,29,14,0,Math.PI*2); c.fill();
        c.fillStyle='#d6b776'; c.font='bold 18px serif'; c.fillText('✦',x,30);
        c.fillStyle=ink; c.font='bold 17px serif'; c.fillText(['ЗЛАТНО','ЛИПА','ИЗВОР','КЛАСИК','ЛОЗЈЕ'][j],x,56,96);
        for(let k=0;k<4;k++) c.fillRect(x-32+k*3,71+3*k,64-6*k,1);
      }
      c.restore();
    }
  });
  const material = polish(new THREE.MeshStandardMaterial({map:wrap,vertexColors:true,roughness:.16,envMapIntensity:1.45}),1.4);
  const reflect = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    reflect.call(material,shader,renderer);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <map_fragment>', `float label = step(.5, vMapUv.y);
        vec2 u = vec2(vMapUv.x, vMapUv.y - 1.);
        vec3 ink = texture2D(map,u).rgb;
        diffuseColor.rgb *= mix(vec3(1.),ink,label);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.135,.71,label);')
      .replace('polishAmount*(', 'polishAmount*(1.-.93*label)*(')
      .replace('#include <opaque_fragment>', `float bottom = 1. - smoothstep(0.,.055,vMapUv.y);
        float side = 1. - saturate(dot(normal,normalize(vViewPosition)));
        outgoingLight *= (1. - .54*bottom)*(1. - .25*label*side);
        outgoingLight += (1.-label)*vec3(.94,.72,.48) * .18 * side*side*side;
        #include <opaque_fragment>`);
  };
  return material;
}

export function bottle(h:number,w:number,body:string,style:number) {
  const b=new Shape(), segments=12, shoulder=[.62,.58,.55,.65,.51][style];
  b.tint(body).lathe(0,0,0,[[0,0],[w*.84,0],[w,.008],[w,h*shoulder],[w*.90,h*(shoulder+.06)],[w*.47,h*.75],[w*.38,h*.79],[w*.38,h*.97]],segments);
  const first=b.uv.length;
  b.tint('#ffffff').lathe(0,0,0,[[w*1.014,h*.17],[w*1.014,h*.49]],segments);
  for(let i=first;i<b.uv.length;i+=2) {
    const v=(b.uv[i+1]/h-.17)/.32;
    b.uv[i+1]=2-(100*style+96-92*v)/512;
  }
  b.tint(['#bc923d','#8d8649','#4e7097','#aa7129','#93402e'][style]);
  b.lathe(0,0,0,[[w*.39,h*.81],[w*.39,h*.87]],segments);
  b.lathe(0,0,0,[[w*.39,h*.94],[w*.47,h*.95],[w*.445,h*.995],[w*.37,h],[0,h]],segments);
  return b;
}
