/** Local details join the existing south sheet batches. No new textures or per-frame work. */
import { OX, OY } from '../../shared/size.js';
import { along, vineRows, orchardPoles, E1, E2, F, lengthOf } from '../../shared/south.js';
import { MAK, makLocal, TRACK, PEACH } from '../../shared/paunov-east.js';
import type { Pt } from '../../shared/world.js';
import type { V3 } from './shape.js';
import type { Kit } from './south.js';

export function retaining(k:Kit,a:V3,b:V3,i:number,picture:(key:string)=>[number,number,number,number]) {
  const {s}=makLocal(a[0]-OX,a[2]-OY);
  const h=MAK.height;
  const dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz);
  const at=(t:number,y:number,d=.186):V3=>[a[0]+dx*t-dz*d/l,y,a[2]+dz*t+dx*d/l];
  const panel=(t:number,u:number,y:number,z:number,c:string,d:number)=>{
    k.hard.tint(c).quad(at(t,y,d),at(u,y,d),at(u,z,d),at(t,z,d));
  };
  k.hard.tint(['#99958b','#aba698','#a49d91','#938e85'][i%4]).beam(a[0],a[2],b[0],b[2],.35,-.3,h,3);
  panel(0,1,0,.14,'#67665c',.178);
  panel(0,.008,.1,h,'#74716a',.18);
  for(let j=0;j<5;j++) {
    const t=.1+j*.18+.06*Math.sin(i*23+j);
    k.hard.tint(j%2?'#7f7969':'#918c7b').tri(at(t,h),at(t+.037,h),at(t+.01,h-.3-.25*Math.cos(j*7+i)));
  }
  k.shine.tint('#785239');
  for(const y of [h+.29,h+.6,h+.9]) k.shine.pipe(at(0,y,0),at(1,y,0),.025,.025,5);
  if(s<238) {
    // Trailing ivy, exposed paper and a torn lower edge.
    if(i%3===0) for(let j=0;j<10;j++) {
      const t=.08+.08*j;
      k.leaf.tint(['#3b572d','#526c3c','#405c36'][j%3]).pipe(at(t,h+.18,.14),at(t+.02,h-.5-.41*Math.cos(j*4+i),.26),.22,.047,5);
    }
    if(i%3===1) {
      k.names.quad(at(.31,.75),at(.53,.84),at(.53,1.46),at(.31,1.46),picture('poster'+(i%3+1)));
      k.hard.tint('#c4bba4').tri(at(.3,.77,.2),at(.39,.63,.2),at(.41,.83,.2));
    }
    return;
  }
  if(s>366) return;
  const tile=['bloom','co2','bees','bloom','bees','co2'][Math.floor(i/3)%6];
  const [u,v,U,V]=picture(tile), j=i%3;
  k.names.quad(at(.005,.23,.2),at(.995,.23,.2),at(.995,h-.32,.2),at(.005,h-.32,.2),
    [u+(U-u)*j/3,v,u+(U-u)*(j+1)/3,V]);
}

export function surfaceDetails(k:Kit, mine:(p:Pt)=>boolean, quick:boolean) {
  const point=(path:Pt[],s:number,o:number):Pt=>{const q=along(path,s,o);return [q.x,q.y];};
  const v=([x,y]:Pt,h:number):V3=>[x+OX,h,y+OY];
  // Utility spans and staked grape rows beyond the peach house.
  orchardPoles.forEach((p,i)=>{
    if(!mine(p)) return;
    k.hard.tint('#958d80').pipe(v(p,-.15),v(p,8.5),.14,.09,7);
    const q=orchardPoles[i+1];
    if(!q) return;
    for(const h of quick?[8.3]:[7.65,8.3]) {
      let a=v(p,h);
      for(let j=1;j<=10;j++) {
        const t=j/10, b=v([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])],h-3*t*(1-t));
        k.shine.tint('#393735').pipe(a,b,.014,.014,3);
        a=b;
      }
    }
  });
  // Grape trellises parallel to the two wheel tracks, with a braced end
  // post at the wire fence and the canopy carried on thin cross wires.
  const garden=(s:number,o:number,h:number)=>v(point(F,s,o),h);
  for(const [i,s] of vineRows.entries()) {
    if(!mine(point(F,s,-17))) continue;
    k.hard.tint('#9d947d').pipe(garden(s,-9,0),garden(s,-7.3,1.72),.057,.048,5);
    for(let j=0;j<6;j++) {
      const o=-7.65-3.45*j, h=1.81+.16*Math.sin(i*4+j);
      k.hard.tint('#bcb196').pipe(garden(s,o,0),garden(s+.09,o,h),.073,.053,5);
      if(!quick) k.shine.tint('#524939').pipe(garden(s,o,h-.14),garden(s,o-3.45,1.63),.013,.013,3);
      k.hard.tint('#705032').pipe(garden(s-.2,o,0),garden(s+.12,o-.45,1.42),.05,.025,4);
    }
  }
  // Leaning stakes on the western side of the track, and the aerial
  // service drop that crosses the street above the low house.
  if(mine(point(F,TRACK,-11))) {
    for(let j=0;j<6;j++) {
      const o=-9-3.65*j;
      k.hard.tint('#937f69').pipe(garden(TRACK-2.33,o,0),garden(TRACK-2.45,o,1.72),.07,.05,5);
    }
    for(const s of [TRACK-11,TRACK+12]) {
      let a=v(orchardPoles[1],8.1);
      for(let i=1;i<=12;i++) {
        const t=i/12, q=garden(TRACK+4+(s-TRACK-4)*t,6.3-39.5*t,8.1-2*t-3.1*t*(1-t));
        k.shine.tint('#38342e').pipe(a,q,.015,.015,4);
        a=q;
      }
    }
  }
  for(let s=PEACH+12;s<258;s+=4.8) {
    if(!mine(point(F,s,-16))) continue;
    for(let o=-10;o>=-22;o-=3) {
      const a=point(F,s,o), b=point(F,s,o-2.85);
      k.hard.tint('#88755a').pipe(v(a,0),v(a,1.65),.05,.04,4);
      k.leaf.tint(s%3<1?'#627539':'#50652b').beam(a[0]+OX,a[1]+OY,b[0]+OX,b[1]+OY,.74,.55,1.32+.17*Math.sin(s+o),1);
    }
  }
  if(!quick) for(let s=198;s<256;s+=.75) {
    const p=point(F,s,10+6*Math.sin(3*s)**2);
    if(!mine(p)) continue;
    for(let j=0;j<5;j++) {
      const x=p[0]+.35*Math.cos(j*4),y=p[1]+.32*Math.sin(j*4);
      k.hard.tint(j%2?'#bca065':'#a7945d').tri(v([x,y],0),v([x+.12,y+.04],0),v([x+.2,y+.1],.54+.22*Math.cos(s+j)));
    }
  }
  // Hairline longitudinal repairs. Sample each stretch once in its owning sheet.
  const spans:[Pt[],number,number,number][]=[
    [E1,MAK.from,376,5.6],[E2,11,lengthOf(E2)-8,-4.8],[F,3,lengthOf(F)-2,1.05]
  ];
  for(const [path,from,to,o] of spans) {
    for(let s=from;s+9<to;s+=19) {
      if(!mine(point(path,s+4,o))) continue;
      let a=point(path,s,o);
      const n=quick?4:11;
      for(let j=1;j<=n;j++) {
        const b=point(path,s+j*9/n,o+.12*Math.sin(s+j*13.6));
        const w=.014+.009*Math.cos(s+j);
        const x=v(a,.009), y=v(b,.009);
        k.hard.tint(j%2?'#484745':'#514e49').quad(x,y,[y[0],y[1],y[2]+w*2],[x[0],x[1],x[2]+w*2]);
        a=b;
      }
    }
  }
  // The narrow median ends at the striped splitter before the Autowelt roundabout.
  for(let s=MAK.from;s<381;s+=1.5) {
    const e=Math.min(381,s+1.5);
    if(!mine(point(E1,(s+e)/2,0))) continue;
    const a=v(point(E1,s,0),0), b=v(point(E1,e,0),0);
    k.hard.tint(Math.floor(s)%3?'#ada798':'#bab4a8').beam(a[0],a[2],b[0],b[2],1.12,-.03,.095);
    if(s>368) for(const o of [-.56,.56]) {
      const c=v(point(E1,s,o),0), d=v(point(E1,e,o),0);
      k.hard.tint(Math.floor(s/1.5)%2?'#e2dfd5':'#363736').beam(c[0],c[2],d[0],d[2],.18,0,.13);
    }
  }
}
